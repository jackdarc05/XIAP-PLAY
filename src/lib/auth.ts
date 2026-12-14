import { NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";

export interface AuthContext {
  userId: string;
  email: string;
  profile: Profile;
}

/**
 * Retrieves the authenticated user and authoritative role from Supabase profiles table.
 * Never trusts client headers or cookies for role claims.
 */
export async function getAuthenticatedContext(): Promise<
  | { ok: true; auth: AuthContext }
  | { ok: false; response: NextResponse }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized: silakan login terlebih dahulu." },
        { status: 401 }
      ),
    };
  }

  const adminClient = createAdminClient();
  const { data: profile, error: profileError } = await adminClient
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Profil pengguna tidak ditemukan." },
        { status: 403 }
      ),
    };
  }

  if (!profile.is_active) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Akun Anda dinonaktifkan. Hubungi administrator." },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    auth: {
      userId: user.id,
      email: user.email || profile.email,
      profile: profile as Profile,
    },
  };
}

export async function requireRole(
  allowedRoles: UserRole[]
): Promise<
  | { ok: true; auth: AuthContext }
  | { ok: false; response: NextResponse }
> {
  const res = await getAuthenticatedContext();
  if (!res.ok) return res;

  if (!allowedRoles.includes(res.auth.profile.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: Anda tidak memiliki izin untuk aksi ini." },
        { status: 403 }
      ),
    };
  }

  return res;
}
