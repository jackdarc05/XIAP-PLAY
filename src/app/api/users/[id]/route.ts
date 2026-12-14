import { NextResponse } from "next/server";
import { getAuthenticatedContext, requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { updateUserSchema } from "@/lib/validators";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const { profile } = guard.auth;

  if (profile.id !== id && !["admin", "operator"].includes(profile.role)) {
    return NextResponse.json(
      { error: "Forbidden: Anda tidak berhak melihat profil pengguna lain." },
      { status: 403 }
    );
  }

  const adminClient = createAdminClient();
  const { data, error } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: "Pengguna tidak ditemukan." },
      { status: 404 }
    );
  }

  return NextResponse.json({ data });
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
