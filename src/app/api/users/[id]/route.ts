import { NextResponse } from "next/server";
import { getAuthenticatedContext, requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { updateUserSchema } from "@/lib/validators";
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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const { profile } = guard.auth;
  const { searchParams } = new URL(request.url);
  const includeDetail = searchParams.get("detail") === "true";

  if (profile.id !== id && !["admin", "operator"].includes(profile.role)) {
    return NextResponse.json(
      { error: "Forbidden: Anda tidak berhak melihat profil pengguna lain." },
      { status: 403 }
    );
  }

  const adminClient = createAdminClient();
  const { data: targetProfile, error } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !targetProfile) {
    return NextResponse.json(
      { error: "Pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  if (!includeDetail) {
    return NextResponse.json({ data: targetProfile });
  }

  await adminClient.rpc("expire_overdue_bookings");

  const [
    { data: bookings },
    { data: payments },
    { data: reviews },
    { data: notifications },
  ] = await Promise.all([
    adminClient
      .from("bookings")
      .select(
        "*, rooms(id, name, category, image_url, console_type, price_per_hour), payments(*)"
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("payments")
      .select(
        "*, bookings(id, booking_code, booking_date, start_hour, duration_hours, status, total_price, rooms(name, category))"
      )
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("reviews")
      .select("*, rooms(name)")
      .eq("user_id", id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("notifications")
      .select("*")
      .eq("user_id", id)
      .order("created_at", { ascending: false })
      .limit(30),
  ]);

  const bookingList = bookings || [];
  const reviewList = reviews || [];
  const roomCounts = new Map<string, number>();

  let activeBookings = 0;
  let completedBookings = 0;
  let cancelledOrExpiredBookings = 0;
  let totalHoursPlayed = 0;
  let totalSpent = 0;

  for (const b of bookingList) {
    if (ACTIVE_STATUSES.has(b.status)) activeBookings += 1;
    if (b.status === "Completed") completedBookings += 1;
    if (CANCELLED_STATUSES.has(b.status)) cancelledOrExpiredBookings += 1;
    if (PAID_OR_ACTIVE_SPEND_STATUSES.has(b.status)) {
      totalSpent += b.total_price;
      totalHoursPlayed += b.duration_hours;
    }
    const rName = (b.rooms as { name?: string } | null)?.name;
    if (rName) roomCounts.set(rName, (roomCounts.get(rName) || 0) + 1);
  }

  let favoriteRoom: string | null = null;
  let maxRoomCount = 0;
  for (const [rName, count] of roomCounts.entries()) {
    if (count > maxRoomCount) {
      maxRoomCount = count;
      favoriteRoom = rName;
    }
  }

  const firstBooking = bookingList[0];
  const stats: MemberStats = {
    totalBookings: bookingList.length,
    activeBookings,
    completedBookings,
    cancelledOrExpiredBookings,
    totalHoursPlayed,
    totalSpent,
    totalReviews: reviewList.length,
    lastBookingDate: firstBooking?.booking_date ?? null,
    lastBookingStatus: (firstBooking?.status as BookingStatus) ?? null,
    lastRoomName: (firstBooking?.rooms as { name?: string } | null)?.name ?? null,
    favoriteRoom,
  };

  return NextResponse.json({
    data: {
      profile: targetProfile,
      bookings: bookingList,
      payments: payments || [],
      reviews: reviewList,
      notifications: notifications || [],
      stats,
    },
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const { profile } = guard.auth;

  if (profile.id !== id && profile.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: Anda tidak berhak mengubah profil ini." },
      { status: 403 }
    );
  }

  const body = await request.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input tidak valid." },
      { status: 400 }
    );
  }

  // Strictly prevent non-admins from changing role or is_active
  const updates: Record<string, unknown> = {};
  if (parsed.data.fullName !== undefined) updates.full_name = parsed.data.fullName;
  if (parsed.data.phone !== undefined) updates.phone = parsed.data.phone;

  if (profile.role === "admin") {
    if (parsed.data.role !== undefined) updates.role = parsed.data.role;
    if (parsed.data.isActive !== undefined) updates.is_active = parsed.data.isActive;
  } else if (parsed.data.role !== undefined || parsed.data.isActive !== undefined) {
    return NextResponse.json(
      { error: "Forbidden: Customer atau operator tidak boleh mengubah role." },
      { status: 403 }
    );
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("profiles")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireRole(["admin"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  if (guard.auth.userId === id) {
    return NextResponse.json(
      { error: "Admin tidak dapat menghapus akunnya sendiri." },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  const { error } = await adminClient.auth.admin.deleteUser(id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ message: "Pengguna berhasil dihapus." });
}
