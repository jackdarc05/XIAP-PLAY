import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { createBookingSchema } from "@/lib/validators";

export async function GET() {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const adminClient = createAdminClient();
  // Expire overdue bookings first so UI always shows fresh state
  await adminClient.rpc("expire_overdue_bookings");

  let query = adminClient
    .from("bookings")
    .select(
      "*, rooms(id, name, category, image_url, console_type, price_per_hour), profiles!bookings_user_id_fkey(id, full_name, email, phone), payments(*)"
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

export async function POST(request: Request) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data booking tidak valid." },
        { status: 400 }
      );
    }

    const { roomId, bookingDate, startHour, durationHours, notes } = parsed.data;
    const adminClient = createAdminClient();

    // Atomic PostgreSQL transaction + GiST exclusion constraint prevents double-booking
    // and strictly calculates total_price on server/DB
    const { data, error } = await adminClient.rpc("create_booking_atomic", {
      p_user_id: guard.auth.userId,
      p_room_id: roomId,
      p_booking_date: bookingDate,
      p_start_hour: startHour,
      p_duration_hours: durationHours,
      p_notes: notes,
    });

    if (error) {
      const isConflict =
        error.message.includes("Jadwal bentrok") ||
        error.code === "23P01";
      return NextResponse.json(
        { error: error.message },
        { status: isConflict ? 409 : 400 }
      );
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan server saat membuat booking." },
      { status: 500 }
    );
  }
}
