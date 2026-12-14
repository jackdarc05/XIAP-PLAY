import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { createRoomSchema } from "@/lib/validators";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("rooms")
    .select("*, room_facilities(*)")
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Ruangan tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ data });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await requireRole(["admin"]);
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const body = await request.json();
  const parsed = createRoomSchema.partial().safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data update ruangan tidak valid." },
      { status: 400 }
    );
  }

  const v = parsed.data;
  const updates: Record<string, unknown> = {};
  if (v.name !== undefined) updates.name = v.name;
  if (v.category !== undefined) updates.category = v.category;
  if (v.description !== undefined) updates.description = v.description;
  if (v.pricePerHour !== undefined) updates.price_per_hour = v.pricePerHour;
  if (v.capacity !== undefined) updates.capacity = v.capacity;
  if (v.consoleType !== undefined) updates.console_type = v.consoleType;
  if (v.tvSpec !== undefined) updates.tv_spec = v.tvSpec;
  if (v.imageUrl !== undefined) updates.image_url = v.imageUrl;
  if (v.galleryUrls !== undefined) updates.gallery_urls = v.galleryUrls;
  if (v.status !== undefined) updates.status = v.status;
  if (v.isFeatured !== undefined) updates.is_featured = v.isFeatured;

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("rooms")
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
  const adminClient = createAdminClient();
  const { error } = await adminClient.from("rooms").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ message: "Ruangan berhasil dihapus." });
}
