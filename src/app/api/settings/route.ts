import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_settings").select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const mapped: Record<string, unknown> = {};
  for (const row of data || []) {
    mapped[row.key] = row.value;
  }

  return NextResponse.json({ data: mapped });
}

export async function PATCH(request: Request) {
  const guard = await requireRole(["admin"]);
  if (!guard.ok) return guard.response;

  const body = await request.json();
  const adminClient = createAdminClient();

  const entries = Object.entries(body as Record<string, unknown>);
  for (const [key, value] of entries) {
    await adminClient
      .from("app_settings")
      .upsert({ key, value }, { onConflict: "key" });
  }

  return NextResponse.json({ message: "Pengaturan berhasil diperbarui." });
}
