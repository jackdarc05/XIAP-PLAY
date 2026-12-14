import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { createRoomSchema } from "@/lib/validators";
import { slugify } from "@/lib/utils";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const maxPrice = searchParams.get("maxPrice");
    const q = searchParams.get("q");

    const supabase = await createClient();
    let query = supabase
      .from("rooms")
      .select("*, room_facilities(*)")
      .order("is_featured", { ascending: false })
      .order("price_per_hour", { ascending: true });

    if (category) {
      query = query.eq("category", category);
    }

    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      query = query.lte("price_per_hour", Number(maxPrice));
    }

    if (q) {
      query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%,console_type.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Gagal mengambil daftar ruangan." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const guard = await requireRole(["admin"]);
  if (!guard.ok) return guard.response;

  try {
    const body = await request.json();
    const parsed = createRoomSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data ruangan tidak valid." },
        { status: 400 }
      );
    }

    const v = parsed.data;
    const adminClient = createAdminClient();
    const slug = `${slugify(v.name)}-${Date.now().toString().slice(-4)}`;

    const { data: room, error: roomError } = await adminClient
      .from("rooms")
      .insert({
        name: v.name,
        slug,
        category: v.category,
        description: v.description,
        price_per_hour: v.pricePerHour,
        capacity: v.capacity,
        console_type: v.consoleType,
        tv_spec: v.tvSpec,
        image_url: v.imageUrl,
        gallery_urls: v.galleryUrls.length > 0 ? v.galleryUrls : [v.imageUrl],
        status: v.status,
        is_featured: v.isFeatured,
      })
      .select("*")
      .single();

    if (roomError || !room) {
      return NextResponse.json(
        { error: roomError?.message || "Gagal membuat ruangan." },
        { status: 400 }
      );
    }

    if (v.facilities.length > 0) {
      await adminClient.from("room_facilities").insert(
        v.facilities.map((fac) => ({
          room_id: room.id,
          name: fac.name,
          icon: fac.icon,
          description: fac.description,
        }))
      );
    }

    return NextResponse.json({ data: room }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyimpan ruangan." },
      { status: 500 }
    );
  }
}
