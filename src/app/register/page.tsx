"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Gamepad2,
  UserPlus,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password !== confirmPassword) {
      setError("Konfirmasi password tidak cocok.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, password }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Registrasi gagal.");
        return;
      }

      setSuccess(
        json.message ||
          "Registrasi berhasil! Silakan login dengan akun baru Anda."
      );
      setTimeout(() => {
        router.push("/login");
      }, 1500);
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-void bg-grid-pattern px-4 py-12">
      <div className="glass-panel neon-border-blue w-full max-w-md rounded-3xl p-8">
        <div className="mb-7 text-center">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue shadow-neon-purple">
              <Gamepad2 className="h-6 w-6 text-white" />
            </div>
            <span className="font-display text-2xl font-extrabold tracking-widest text-white">
              PLAY<span className="text-gradient-neon">ZONE</span>
            </span>
          </Link>
          <h1 className="mt-5 font-display text-2xl font-bold text-white">
            Buat Akun PLAYZONE
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Daftar sekali untuk akses reservasi instan & riwayat transaksi
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              minLength={3}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-neon-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-neon-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Nomor WhatsApp / HP
            </label>
            <input
              type="tel"
              required
              minLength={8}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="081234567890"
              className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-neon-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Password (min. 8 karakter)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-neon-blue focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Konfirmasi Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-neon-blue focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue py-3.5 text-sm font-bold text-white shadow-neon-purple transition hover:opacity-95 disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Mendaftarkan...</span>
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                <span>Daftar Akun</span>
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-neon-cyan hover:underline">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
