import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const adminClient = createAdminClient();

  const { data: existing, error: findErr } = await adminClient
    .from("bookings")
    .select("*")
    .eq("id", id)
    .single();

  if (findErr || !existing) {
    return NextResponse.json(
      { error: "Booking tidak ditemukan." },
      { status: 404 }
    );
  }

  const isOwner = existing.user_id === guard.auth.userId;
  const isStaff = ["admin", "operator"].includes(guard.auth.profile.role);

  if (!isOwner && !isStaff) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (!["Pending Payment", "Waiting Approval", "Paid"].includes(existing.status)) {
    return NextResponse.json(
      { error: `Booking berstatus '${existing.status}' tidak dapat dibatalkan.` },
      { status: 400 }
    );
  }

  const { data: updated, error: updateErr } = await adminClient
    .from("bookings")
    .update({ status: "Cancelled" })
    .eq("id", id)
    .select("*")
    .single();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }

  await adminClient
    .from("payments")
    .update({ transaction_status: "cancel" })
    .eq("booking_id", id)
    .eq("transaction_status", "pending");

  await adminClient.from("notifications").insert({
    user_id: existing.user_id,
    title: "Booking Dibatalkan",
    message: `Booking ${existing.booking_code} telah dibatalkan dan slot jadwal dibebaskan.`,
    type: "booking",
    related_booking_id: existing.id,
  });

  return NextResponse.json({ data: updated });
}
