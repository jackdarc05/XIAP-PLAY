import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET() {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const adminClient = createAdminClient();
  let query = adminClient
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (guard.auth.profile.role !== "admin") {
    query = query.eq("user_id", guard.auth.userId);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}
