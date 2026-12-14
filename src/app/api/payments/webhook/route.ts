import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { mapMidtransStatus, verifyMidtransSignature } from "@/lib/midtrans";

export async function POST(request: Request) {
  try {
    const payload = await request.json();

    const orderId = String(payload.order_id || "");
    const statusCode = String(payload.status_code || "");
    const grossAmount = String(payload.gross_amount || "");
    const signatureKey = String(payload.signature_key || "");
    const transactionStatus = String(payload.transaction_status || "");
    const fraudStatus = payload.fraud_status ? String(payload.fraud_status) : undefined;
    const paymentType = String(payload.payment_type || "");
    const transactionId = String(payload.transaction_id || "");

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return NextResponse.json(
        { error: "Payload webhook Midtrans tidak lengkap." },
        { status: 400 }
      );
    }

    // 1. Verify authentic Midtrans SHA-512 signature
    const isValidSignature = verifyMidtransSignature({
      orderId,
      statusCode,
      grossAmount,
      signatureKey,
    });

    if (!isValidSignature) {
      return NextResponse.json(
        { error: "Invalid Midtrans webhook signature." },
        { status: 401 }
      );
    }

    const adminClient = createAdminClient();

    // 2. Lookup payment & booking
    const { data: payment, error: findErr } = await adminClient
      .from("payments")
      .select("*, bookings(id, booking_code, user_id, status)")
      .eq("order_id", orderId)
      .single();

    if (findErr || !payment) {
      return NextResponse.json(
        { error: "Order ID pembayaran tidak ditemukan." },
        { status: 404 }
      );
    }

    // 3. Validate paid amount matches database amount
    const parsedGross = Math.round(Number(grossAmount));
    if (Number.isNaN(parsedGross) || parsedGross !== payment.amount) {
      return NextResponse.json(
        { error: "Nominal pembayaran tidak sesuai dengan tagihan." },
        { status: 400 }
      );
    }

    const mapped = mapMidtransStatus(transactionStatus, fraudStatus);

    // 4. Idempotency guard: if already settled/captured, acknowledge 200 OK without duplicating updates/notifications
    if (
      (payment.transaction_status === "settlement" ||
        payment.transaction_status === "capture") &&
      mapped.isPaid
    ) {
      return NextResponse.json({
        message: "Webhook idempotent: transaksi sudah diproses sebelumnya.",
      });
    }

    // 5. Update payment record
    await adminClient
      .from("payments")
      .update({
        transaction_status: mapped.paymentStatus,
        fraud_status: fraudStatus || "",
        payment_type: paymentType,
        transaction_id: transactionId,
        raw_notification: payload,
        paid_at: mapped.isPaid ? new Date().toISOString() : payment.paid_at,
      })
      .eq("id", payment.id);

    // 6. Update booking status & create notifications
    if (mapped.bookingStatus && payment.bookings) {
      const currentBookingStatus = payment.bookings.status;
      if (
        !["Confirmed", "In Progress", "Completed"].includes(currentBookingStatus)
      ) {
        await adminClient
          .from("bookings")
          .update({ status: mapped.bookingStatus })
          .eq("id", payment.booking_id);
      }

      if (mapped.isPaid) {
        await adminClient.from("notifications").insert({
          user_id: payment.user_id,
          title: "Pembayaran Berhasil!",
          message: `Pembayaran untuk ${payment.bookings.booking_code} berhasil diverifikasi. Booking Anda sedang menunggu persetujuan operator.`,
          type: "payment",
          related_booking_id: payment.booking_id,
        });

        const { data: staffUsers } = await adminClient
          .from("profiles")
          .select("id")
          .in("role", ["operator", "admin"])
          .eq("is_active", true);

        if (staffUsers && staffUsers.length > 0) {
          await adminClient.from("notifications").insert(
            staffUsers.map((s) => ({
              user_id: s.id,
              title: "Pembayaran Diterima — Perlu Persetujuan",
              message: `Booking ${payment.bookings.booking_code} telah lunas (${paymentType || "Midtrans"}) dan siap disetujui.`,
              type: "approval",
              related_booking_id: payment.booking_id,
            }))
          );
        }
      } else if (
        mapped.bookingStatus === "Expired" ||
        mapped.bookingStatus === "Cancelled"
      ) {
        await adminClient.from("notifications").insert({
          user_id: payment.user_id,
          title: `Pembayaran ${mapped.bookingStatus}`,
          message: `Transaksi ${orderId} untuk ${payment.bookings.booking_code} berstatus ${mapped.paymentStatus}.`,
          type: "payment",
          related_booking_id: payment.booking_id,
        });
      }
    }

    return NextResponse.json({ message: "Webhook processed successfully." });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses webhook Midtrans." },
      { status: 500 }
    );
  }
}
