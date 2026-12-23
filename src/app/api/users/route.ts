import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import type { BookingStatus, MemberStats } from "@/types/database";

const ACTIVE_STATUSES = new Set<string>([
  "Pending Payment",
  "Paid",
  "Waiting Approval",
  "Confirmed",
  "In Progress",
]);

const PAID_OR_ACTIVE_SPEND_STATUSES = new Set<string>([
  "Paid",
  "Waiting Approval",
  "Confirmed",
  "In Progress",
  "Completed",
]);

const CANCELLED_STATUSES = new Set<string>(["Rejected", "Cancelled", "Expired"]);

export async function GET() {
  const guard = await requireRole(["admin", "operator"]);
  if (!guard.ok) return guard.response;

  const adminClient = createAdminClient();
  await adminClient.rpc("expire_overdue_bookings");

  const [
    { data: profiles, error: profilesError },
    { data: bookings, error: bookingsError },
    { data: reviews },
  ] = await Promise.all([
    adminClient.from("profiles").select("*").order("created_at", { ascending: false }),
    adminClient
      .from("bookings")
      .select("user_id, status, duration_hours, total_price, booking_date, created_at, rooms(name)")
      .order("created_at", { ascending: false }),
    adminClient.from("reviews").select("user_id"),
  ]);

  if (profilesError) {
    return NextResponse.json({ error: profilesError.message }, { status: 500 });
  }
  if (bookingsError) {
    return NextResponse.json({ error: bookingsError.message }, { status: 500 });
  }

  const reviewCountMap = new Map<string, number>();
  for (const r of reviews || []) {
    reviewCountMap.set(r.user_id, (reviewCountMap.get(r.user_id) || 0) + 1);
  }

  const bookingAggMap = new Map<
    string,
    MemberStats & { roomCounts: Map<string, number> }
  >();

  for (const b of bookings || []) {
    const roomObj = b.rooms as unknown as { name: string } | null;
    const roomName = roomObj?.name || null;

    let agg = bookingAggMap.get(b.user_id);
    if (!agg) {
      agg = {
        totalBookings: 0,
        activeBookings: 0,
        completedBookings: 0,
        cancelledOrExpiredBookings: 0,
        totalHoursPlayed: 0,
        totalSpent: 0,
        totalReviews: reviewCountMap.get(b.user_id) || 0,
        lastBookingDate: b.booking_date,
        lastBookingStatus: b.status as BookingStatus,
        lastRoomName: roomName,
        favoriteRoom: null,
        roomCounts: new Map<string, number>(),
      };
      bookingAggMap.set(b.user_id, agg);
    }

    agg.totalBookings += 1;
    if (ACTIVE_STATUSES.has(b.status)) agg.activeBookings += 1;
    if (b.status === "Completed") agg.completedBookings += 1;
    if (CANCELLED_STATUSES.has(b.status)) agg.cancelledOrExpiredBookings += 1;
    if (PAID_OR_ACTIVE_SPEND_STATUSES.has(b.status)) {
      agg.totalSpent += b.total_price;
      agg.totalHoursPlayed += b.duration_hours;
    }
    if (roomName) {
      agg.roomCounts.set(roomName, (agg.roomCounts.get(roomName) || 0) + 1);
    }
  }

  const enriched = (profiles || []).map((p) => {
    const agg = bookingAggMap.get(p.id);
    let favoriteRoom: string | null = null;
    if (agg && agg.roomCounts.size > 0) {
      let maxCount = 0;
      for (const [rName, count] of agg.roomCounts.entries()) {
        if (count > maxCount) {
          maxCount = count;
          favoriteRoom = rName;
        }
      }
    }

    const member_stats: MemberStats = agg
      ? {
          totalBookings: agg.totalBookings,
          activeBookings: agg.activeBookings,
          completedBookings: agg.completedBookings,
          cancelledOrExpiredBookings: agg.cancelledOrExpiredBookings,
          totalHoursPlayed: agg.totalHoursPlayed,
          totalSpent: agg.totalSpent,
          totalReviews: reviewCountMap.get(p.id) || 0,
          lastBookingDate: agg.lastBookingDate,
          lastBookingStatus: agg.lastBookingStatus,
          lastRoomName: agg.lastRoomName,
          favoriteRoom,
        }
      : {
          totalBookings: 0,
          activeBookings: 0,
          completedBookings: 0,
          cancelledOrExpiredBookings: 0,
          totalHoursPlayed: 0,
          totalSpent: 0,
          totalReviews: reviewCountMap.get(p.id) || 0,
          lastBookingDate: null,
          lastBookingStatus: null,
          lastRoomName: null,
          favoriteRoom: null,
        };

    return { ...p, member_stats };
  });

  return NextResponse.json({ data: enriched });
}
