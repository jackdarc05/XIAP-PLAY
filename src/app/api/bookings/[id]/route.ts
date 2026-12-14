import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const adminClient = createAdminClient();
  await adminClient.rpc("expire_overdue_bookings");

  const { data: booking, error } = await adminClient
    .from("bookings")
    .select(
      "*, rooms(id, name, category, image_url, console_type, price_per_hour), profiles!bookings_user_id_fkey(id, full_name, email, phone), payments(*)"
    )
    .eq("id", id)
    .single();

  if (error || !booking) {
    return NextResponse.json(
      { error: "Booking tidak ditemukan." },
      { status: 404 }
    );
  }

  if (
    guard.auth.profile.role === "customer" &&
    booking.user_id !== guard.auth.userId
  ) {
    return NextResponse.json(
      { error: "Forbidden: Anda tidak berhak melihat booking ini." },
      { status: 403 }
    );
  }

  return NextResponse.json({ data: booking });
}
