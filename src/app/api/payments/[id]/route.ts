import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const guard = await getAuthenticatedContext();
  if (!guard.ok) return guard.response;

  const { id } = await params;
  const adminClient = createAdminClient();
  const { data: payment, error } = await adminClient
    .from("payments")
    .select("*, bookings(*, rooms(name, category))")
    .eq("id", id)
    .single();

  if (error || !payment) {
    return NextResponse.json(
      { error: "Transaksi pembayaran tidak ditemukan." },
      { status: 404 }
    );
  }

  if (
    guard.auth.profile.role === "customer" &&
    payment.user_id !== guard.auth.userId
  ) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({ data: payment });
}
