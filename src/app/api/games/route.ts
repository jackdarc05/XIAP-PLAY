import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { createGameSchema } from "@/lib/validators";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select("*")
    .order("title", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  const guard = await requireRole(["admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const parsed = createGameSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data game tidak valid." },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("games")
    .insert({
      title: v.title,
      genre: v.genre,
      platform: v.platform,
      max_players: v.maxPlayers,
      cover_url: v.coverUrl,
      is_available: v.isAvailable,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
