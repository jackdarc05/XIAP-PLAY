import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

const PAID_STATUSES = [
  "Paid",
  "Waiting Approval",
  "Confirmed",
  "In Progress",
  "Completed",
];

export async function GET(request: Request) {
  const guard = await requireRole(["admin", "operator"]);
  if (!guard.ok) return guard.response;

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "monthly";
  let startDate = searchParams.get("startDate");
  let endDate = searchParams.get("endDate");

  if (!startDate && !endDate) {
    const now = new Date();
    endDate = now.toISOString().slice(0, 10);
    const start = new Date(now);
    if (period === "weekly") start.setDate(start.getDate() - 7);
    else if (period === "monthly") start.setDate(start.getDate() - 30);
    startDate = start.toISOString().slice(0, 10);
  }

  const adminClient = createAdminClient();
  let query = adminClient
    .from("bookings")
    .select("booking_date, total_price, status")
    .in("status", PAID_STATUSES)
    .order("booking_date", { ascending: true });

  if (startDate) query = query.gte("booking_date", startDate);
  if (endDate) query = query.lte("booking_date", endDate);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const grouped = new Map<string, { revenue: number; count: number }>();
  let totalRevenue = 0;

  for (const row of data || []) {
    totalRevenue += row.total_price;
    const prev = grouped.get(row.booking_date) || { revenue: 0, count: 0 };
    grouped.set(row.booking_date, {
      revenue: prev.revenue + row.total_price,
      count: prev.count + 1,
    });
  }

  const series = Array.from(grouped.entries()).map(([label, val]) => ({
    label,
    revenue: val.revenue,
    count: val.count,
  }));

  return NextResponse.json({
    data: {
      totalRevenue,
      totalTransactions: (data || []).length,
      series,
    },
  });
}
