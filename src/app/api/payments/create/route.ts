import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { createMidtransSnapTransaction } from "@/lib/midtrans";
import { createPaymentSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = createPaymentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "ID booking tidak valid." },
        { status: 400 }
      );
    }

    const adminClient = createAdminClient();
    await adminClient.rpc("expire_overdue_bookings");

    const { data: booking, error: bookingErr } = await adminClient
      .from("bookings")
      .select("*, rooms(id, name, category), profiles!bookings_user_id_fkey(full_name, email, phone)")
      .eq("id", parsed.data.bookingId)
      .single();

    if (bookingErr || !booking) {
      return NextResponse.json(
        { error: "Booking tidak ditemukan." },
        { status: 404 }
      );
    }

    if (
      booking.user_id !== guard.auth.userId &&
      guard.auth.profile.role !== "admin"
    ) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    if (booking.status !== "Pending Payment") {
      return NextResponse.json(
        { error: `Booking berstatus '${booking.status}' tidak dapat dibayar lagi.` },
        { status: 400 }
      );
    }

    if (new Date(booking.payment_deadline).getTime() <= Date.now()) {
      await adminClient.rpc("expire_overdue_bookings");
      return NextResponse.json(
        { error: "Batas waktu pembayaran telah berakhir (Expired)." },
        { status: 400 }
      );
    }

    // Reuse existing pending Snap token if already generated for this booking
    const { data: existingPayment } = await adminClient
      .from("payments")
      .select("*")
      .eq("booking_id", booking.id)
      .eq("transaction_status", "pending")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingPayment?.snap_token) {
      return NextResponse.json({
        data: {
          paymentId: existingPayment.id,
          orderId: existingPayment.order_id,
          snapToken: existingPayment.snap_token,
          redirectUrl: existingPayment.snap_redirect_url,
          amount: existingPayment.amount,
        },
      });
    }

    const orderId = `PAY-${booking.booking_code}-${Date.now().toString().slice(-5)}`;
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    // Authoritative server-calculated amount from database booking
    const snap = await createMidtransSnapTransaction({
      orderId,
      grossAmount: booking.total_price,
      customerName: booking.profiles?.full_name || guard.auth.profile.full_name,
      customerEmail: booking.profiles?.email || guard.auth.email,
      customerPhone: booking.profiles?.phone || guard.auth.profile.phone,
      itemId: booking.room_id,
      itemName: `${booking.rooms?.name || "PLAYZONE Room"} (${booking.duration_hours} jam)`,
      appUrl,
      bookingId: booking.id,
    });

    const { data: insertedPayment, error: insertErr } = await adminClient
      .from("payments")
      .insert({
        booking_id: booking.id,
        user_id: booking.user_id,
        order_id: orderId,
        amount: booking.total_price,
        snap_token: snap.token,
        snap_redirect_url: snap.redirect_url,
        transaction_status: "pending",
      })
      .select("*")
      .single();

    if (insertErr || !insertedPayment) {
      return NextResponse.json(
        { error: insertErr?.message || "Gagal menyimpan transaksi pembayaran." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        data: {
          paymentId: insertedPayment.id,
          orderId: insertedPayment.order_id,
          snapToken: insertedPayment.snap_token,
          redirectUrl: insertedPayment.snap_redirect_url,
          amount: insertedPayment.amount,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Gagal membuat transaksi Midtrans.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
