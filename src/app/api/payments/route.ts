import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const adminClient = createAdminClient();
  let query = adminClient
    .from("payments")
    .select(
      "*, bookings(id, booking_code, booking_date, start_hour, duration_hours, status, total_price, rooms(name, category)), profiles(full_name, email)"
    )
    .order("created_at", { ascending: false });

  if (guard.auth.profile.role === "customer") {
    query = query.eq("user_id", guard.auth.userId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
