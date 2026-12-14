"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal mengirim tautan reset password.");
        return;
      }

      setSuccess(
        json.message ||
          "Tautan reset password telah dikirim ke email Anda. Silakan periksa inbox atau folder spam."
      );
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-void bg-grid-pattern px-4 py-12">
      <div className="glass-panel neon-border-purple w-full max-w-md rounded-3xl p-8">
        <Link
          href="/login"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Kembali ke Login
        </Link>

        <h1 className="font-display text-2xl font-bold text-white">
          Lupa Password
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Masukkan email terdaftar Anda. Kami akan mengirimkan tautan untuk mengatur ulang password.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3.5 text-xs text-emerald-300">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Alamat Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-neon-purple focus:outline-none"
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
                <span>Mengirim...</span>
              </>
            ) : (
              <>
                <Mail className="h-4 w-4" />
                <span>Kirim Tautan Reset</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
