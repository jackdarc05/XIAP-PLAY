import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createReviewSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = searchParams.get("roomId");

  const supabase = await createClient();
  let query = supabase
    .from("reviews")
    .select("*, profiles(full_name, avatar_url), rooms(name)")
    .order("created_at", { ascending: false });

  if (roomId) {
    query = query.eq("room_id", roomId);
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

  const body = await request.json();
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data ulasan tidak valid." },
      { status: 400 }
    );
  }

  const adminClient = createAdminClient();
  const { data: booking, error: bookingErr } = await adminClient
    .from("bookings")
    .select("id, user_id, room_id, status")
    .eq("id", parsed.data.bookingId)
    .single();

  if (bookingErr || !booking) {
    return NextResponse.json({ error: "Booking tidak ditemukan." }, { status: 404 });
  }

  if (booking.user_id !== guard.auth.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (booking.status !== "Completed") {
    return NextResponse.json(
      { error: "Ulasan hanya dapat diberikan setelah sesi selesai (Completed)." },
      { status: 400 }
    );
  }

  const { data, error } = await adminClient
    .from("reviews")
    .insert({
      user_id: guard.auth.userId,
      room_id: booking.room_id,
      booking_id: booking.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Anda sudah memberikan ulasan untuk booking ini." },
      { status: 400 }
    );
  }

  return NextResponse.json({ data }, { status: 201 });
}
