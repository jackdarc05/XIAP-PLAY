"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Gamepad2,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  LogIn,
  UserPlus,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getSupabasePublicKey } from "@/lib/supabase/config";
import { NotificationBell } from "@/components/NotificationBell";
import type { Profile } from "@/types/database";

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !getSupabasePublicKey()
    ) {
      setLoadingAuth(false);
      return;
    }

    const supabase = createClient();

    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        setProfile((data as Profile) || null);
      } else {
        setProfile(null);
      }
      setLoadingAuth(false);
    }

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      loadUser();
    });

    return () => subscription.unsubscribe();
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setProfile(null);
    router.push("/login");
    router.refresh();
  };

  const dashboardHref =
    profile?.role === "admin"
      ? "/dashboard/admin"
      : profile?.role === "operator"
      ? "/dashboard/operator"
      : "/dashboard/customer";

  const navLinks = [
    { href: "/", label: "Beranda" },
    { href: "/rooms", label: "Katalog Ruangan" },
    { href: "/#facilities", label: "Fasilitas" },
    { href: "/#how-to-book", label: "Cara Booking" },
    { href: "/#faq", label: "FAQ" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-void/80 backdrop-blur-xl">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link href="/" className="group flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue shadow-neon-purple transition group-hover:scale-105">
            <Gamepad2 className="h-5 w-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-display text-lg font-extrabold tracking-widest text-white">
              PLAY<span className="text-gradient-neon">ZONE</span>
            </span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-slate-400">
              Premium Gaming Lounge
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {navLinks.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`text-sm font-medium transition ${
                  active
                    ? "text-white"
                    : "text-slate-300 hover:text-neon-violet"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {loadingAuth ? (
            <div className="h-10 w-32 animate-pulse rounded-xl bg-surface" />
          ) : profile ? (
            <>
              <NotificationBell userId={profile.id} />
              <Link
                href={dashboardHref}
                className="flex items-center gap-2 rounded-xl border border-neon-purple/40 bg-neon-purple/15 px-4 py-2 text-sm font-semibold text-white transition hover:bg-neon-purple/30 hover:shadow-neon-purple"
              >
                <LayoutDashboard className="h-4 w-4 text-neon-violet" />
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title="Keluar"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-surface text-slate-300 transition hover:border-rose-500/50 hover:text-rose-400"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-surface/70 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-white/25 hover:text-white"
              >
                <LogIn className="h-4 w-4" />
                <span>Masuk</span>
              </Link>
              <Link
                href="/register"
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2 text-sm font-semibold text-white shadow-neon-purple transition hover:opacity-90"
              >
                <UserPlus className="h-4 w-4" />
                <span>Daftar</span>
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-surface text-slate-200 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-obsidian px-4 pb-5 pt-3 md:hidden">
          <div className="flex flex-col gap-2">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-slate-200 hover:bg-white/5"
              >
                {item.label}
              </Link>
            ))}
            <div className="my-2 border-t border-white/10" />
            {profile ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-xl bg-neon-purple/20 px-3 py-2.5 text-sm font-semibold text-white"
                >
                  <LayoutDashboard className="h-4 w-4 text-neon-violet" />
                  Dashboard ({profile.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-rose-400 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Keluar
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-white/10 bg-surface py-2.5 text-center text-sm font-semibold text-white"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue py-2.5 text-center text-sm font-semibold text-white"
                >
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
