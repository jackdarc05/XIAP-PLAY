import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const guard = await requireRole(["admin", "operator"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const adminClient = createAdminClient();
  let query = adminClient
    .from("bookings")
    .select("room_id, total_price, status, rooms(name, category)")
    .not("status", "in", '("Rejected","Cancelled","Expired")');

  if (startDate) query = query.gte("booking_date", startDate);
  if (endDate) query = query.lte("booking_date", endDate);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const stats = new Map<
    string,
    { name: string; category: string; count: number; revenue: number }
  >();

  for (const row of data || []) {
    const room = row.rooms as unknown as { name: string; category: string } | null;
    if (!room) continue;
    const prev = stats.get(row.room_id) || {
      name: room.name,
      category: room.category,
      count: 0,
      revenue: 0,
    };
    stats.set(row.room_id, {
      ...prev,
      count: prev.count + 1,
      revenue: prev.revenue + row.total_price,
    });
  }

  const popular = Array.from(stats.values()).sort((a, b) => b.count - a.count);

  return NextResponse.json({ data: popular });
}
