import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const roomId = searchParams.get("roomId");
  const date = searchParams.get("date");

  if (!roomId || !date) {
    return NextResponse.json(
      { error: "Parameter roomId dan date wajib diisi." },
      { status: 400 }
    );
  }

  try {
    const adminClient = createAdminClient();
    await adminClient.rpc("expire_overdue_bookings");

    const { data, error } = await adminClient
      .from("bookings")
      .select("start_hour, duration_hours, status")
      .eq("room_id", roomId)
      .eq("booking_date", date)
      .not("status", "in", '("Rejected","Cancelled","Expired")');

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data || [] });
  } catch {
    return NextResponse.json(
      { error: "Gagal memeriksa ketersediaan jadwal." },
      { status: 500 }
    );
  }
}
