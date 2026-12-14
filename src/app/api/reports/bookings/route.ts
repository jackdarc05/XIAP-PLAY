import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

function resolveDateRange(searchParams: URLSearchParams) {
  const period = searchParams.get("period") || "monthly";
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  if (startDate || endDate) {
    return { startDate, endDate };
  }

  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  const start = new Date(now);
  if (period === "daily") {
    // today only
  } else if (period === "weekly") {
    start.setDate(start.getDate() - 7);
  } else {
    start.setDate(start.getDate() - 30);
  }
  return { startDate: start.toISOString().slice(0, 10), endDate: end };
}

export async function GET(request: Request) {
  const guard = await requireRole(["admin", "operator"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const { startDate, endDate } = resolveDateRange(searchParams);

  const adminClient = createAdminClient();
  let query = adminClient
    .from("bookings")
    .select(
      "booking_code, booking_date, duration_hours, total_price, status, rooms(name, category), profiles!bookings_user_id_fkey(full_name)"
    )
    .order("booking_date", { ascending: false });

  if (startDate) query = query.gte("booking_date", startDate);
  if (endDate) query = query.lte("booking_date", endDate);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (data || []).map((row) => {
    const room = row.rooms as unknown as { name: string; category: string } | null;
    const prof = row.profiles as unknown as { full_name: string } | null;
    return {
      booking_code: row.booking_code,
      booking_date: row.booking_date,
      room_name: room?.name || "-",
      room_category: room?.category || "-",
      customer_name: prof?.full_name || "-",
      duration_hours: row.duration_hours,
      total_price: row.total_price,
      status: row.status,
    };
  });

  return NextResponse.json({ data: rows });
}
