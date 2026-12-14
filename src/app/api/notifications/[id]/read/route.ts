import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const adminClient = createAdminClient();

  const { data: notif } = await adminClient
    .from("notifications")
    .select("id, user_id")
    .eq("id", id)
    .single();

  if (!notif) {
    return NextResponse.json(
      { error: "Notifikasi tidak ditemukan." },
      { status: 404 }
    );
  }

  if (
    notif.user_id !== guard.auth.userId &&
    guard.auth.profile.role !== "admin"
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const { data, error } = await adminClient
    .from("notifications")
    .update({ is_read: true })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data });
}
