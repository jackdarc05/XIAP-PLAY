import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { updateBookingStatusSchema } from "@/lib/validators";

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  Paid: ["Confirmed", "Rejected"],
  "Waiting Approval": ["Confirmed", "Rejected"],
  Confirmed: ["In Progress", "Rejected"],
  "In Progress": ["Completed"],
};

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireRole(["operator", "admin"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const body = await request.json();
  const parsed = updateBookingStatusSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Status tidak valid." },
      { status: 400 }
    );
  }

  const { status: nextStatus, rejectionReason } = parsed.data;
  const adminClient = createAdminClient();

  const { data: existing, error: findErr } = await adminClient
    .from("bookings")
    .select("*, rooms(name)")
    .eq("id", id)
    .single();

  if (findErr || !existing) {
    return NextResponse.json(
      { error: "Booking tidak ditemukan." },
      { status: 404 }
    );
  }

  const allowedNext = ALLOWED_TRANSITIONS[existing.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    return NextResponse.json(
      {
        error: `Transisi status tidak valid dari '${existing.status}' ke '${nextStatus}'.`,
      },
      { status: 400 }
    );
  }

  const { data: updated, error: updateErr } = await adminClient
    .from("bookings")
    .update({
      status: nextStatus,
      rejection_reason: nextStatus === "Rejected" ? rejectionReason : existing.rejection_reason,
      approved_by: guard.auth.userId,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  const notifMap: Record<string, { title: string; message: string }> = {
    Confirmed: {
      title: "Booking Disetujui!",
      message: `Booking ${existing.booking_code} (${existing.rooms?.name}) telah disetujui. Silakan datang 10 menit sebelum jadwal main.`,
    },
    Rejected: {
      title: "Booking Ditolak",
      message: `Booking ${existing.booking_code} ditolak. Alasan: ${rejectionReason || "Jadwal tidak tersedia"}.`,
    },
    "In Progress": {
      title: "Sesi Gaming Dimulai",
      message: `Selamat bermain! Sesi untuk ${existing.booking_code} sedang berlangsung.`,
    },
    Completed: {
      title: "Sesi Selesai — Terima Kasih!",
      message: `Sesi ${existing.booking_code} telah selesai. Jangan lupa berikan ulasan ruangan Anda!`,
    },
  };

  const notif = notifMap[nextStatus];
  if (notif) {
    await adminClient.from("notifications").insert({
      user_id: existing.user_id,
      title: notif.title,
      message: notif.message,
      type: "approval",
      related_booking_id: existing.id,
    });
  }

  return NextResponse.json({ data: updated });
}
