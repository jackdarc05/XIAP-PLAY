import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { UserRole } from "@/types/database";
import { getSupabasePublicKey } from "./config";

const ROLE_ROUTE_RULES: Array<{ prefix: string; allowedRoles: UserRole[] }> = [
  { prefix: "/dashboard/admin", allowedRoles: ["admin"] },
  { prefix: "/dashboard/operator", allowedRoles: ["operator", "admin"] },
  { prefix: "/dashboard/customer", allowedRoles: ["customer", "operator", "admin"] },
  { prefix: "/payment", allowedRoles: ["customer", "operator", "admin"] },
];

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publicKey = getSupabasePublicKey();

  if (!url || !publicKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(url, publicKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options: CookieOptions }>) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const matchedRule = ROLE_ROUTE_RULES.find((rule) =>
    pathname.startsWith(rule.prefix)
  );

  if (matchedRule) {
    if (!user) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single();

    if (!profile || !profile.is_active) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("error", "inactive");
      return NextResponse.redirect(loginUrl);
    }

    if (!matchedRule.allowedRoles.includes(profile.role as UserRole)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname =
        profile.role === "admin"
          ? "/dashboard/admin"
          : profile.role === "operator"
          ? "/dashboard/operator"
          : "/dashboard/customer";
      return NextResponse.redirect(redirectUrl);
    }
  }

  // Redirect authenticated users away from /login or /register
  if (user && (pathname === "/login" || pathname === "/register")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    const dest =
      profile?.role === "admin"
        ? "/dashboard/admin"
        : profile?.role === "operator"
        ? "/dashboard/operator"
        : "/dashboard/customer";
    const urlRedirect = request.nextUrl.clone();
    urlRedirect.pathname = dest;
    return NextResponse.redirect(urlRedirect);
  }

  return supabaseResponse;
}
