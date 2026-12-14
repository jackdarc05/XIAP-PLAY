"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Calendar,
  CreditCard,
  Bell,
  User,
  Loader2,
  CheckCheck,
  XCircle,
  Star,
  PlusCircle,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StatusBadge } from "@/components/StatusBadge";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, formatTimeRange, formatDateID } from "@/lib/utils";
import type { Booking, Notification, Profile } from "@/types/database";

export default function CustomerDashboardPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"bookings" | "notifications" | "profile">("bookings");

  // Profile edit state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [feedback, setFeedback] = useState("");

  // Review state
  const [reviewBookingId, setReviewBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const [profRes, bookRes, notifRes] = await Promise.all([
        fetch(`/api/users/${user.id}`, { cache: "no-store" }),
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
      ]);

      if (profRes.ok) {
        const pJson = await profRes.json();
        setProfile(pJson.data);
        setFullName(pJson.data.full_name || "");
        setPhone(pJson.data.phone || "");
      }
      if (bookRes.ok) {
        const bJson = await bookRes.json();
        setBookings(bJson.data || []);
      }
      if (notifRes.ok) {
        const nJson = await notifRes.json();
        setNotifications(nJson.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCancelBooking = async (bookingId: string) => {
    if (!confirm("Yakin ingin membatalkan booking ini?")) return;
    const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal membatalkan booking.");
      return;
    }
    loadData();
  };

  const handleMarkNotificationRead = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, { method: "PATCH" });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSavingProfile(true);
    setFeedback("");
    try {
      const res = await fetch(`/api/users/${profile.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(json.error || "Gagal memperbarui profil.");
      } else {
        setProfile(json.data);
        setFeedback("Profil berhasil diperbarui!");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBookingId) return;
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: reviewBookingId, rating, comment }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal mengirim ulasan.");
      } else {
        alert("Terima kasih atas ulasan Anda!");
        setReviewBookingId(null);
        setComment("");
      }
    } finally {
      setSubmittingReview(false);
    }
  };

  const activeBookings = bookings.filter((b) =>
    ["Pending Payment", "Paid", "Waiting Approval", "Confirmed", "In Progress"].includes(
      b.status
    )
  );
  const totalSpent = bookings
    .filter((b) => ["Waiting Approval", "Confirmed", "In Progress", "Completed", "Paid"].includes(b.status))
    .reduce((acc, b) => acc + b.total_price, 0);

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-neon-violet" />
          </div>
        ) : (
          <>
            {/* Header & Quick CTA */}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-neon-violet">
                  Customer Hub
                </p>
                <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
                  Halo, {profile?.full_name || "Gamer"}
                </h1>
              </div>
              <Link
                href="/rooms"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-5 py-3 text-sm font-bold text-white shadow-neon-purple hover:opacity-95"
              >
                <PlusCircle className="h-4 w-4" />
                <span>Booking Ruangan Baru</span>
              </Link>
            </div>

            {/* Summary Cards */}
            <div className="mb-8 grid gap-5 sm:grid-cols-3">
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-xs text-slate-400">Booking Aktif</p>
                <p className="mt-2 font-display text-3xl font-extrabold text-white">
                  {activeBookings.length}
                </p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-xs text-slate-400">Total Riwayat Booking</p>
                <p className="mt-2 font-display text-3xl font-extrabold text-neon-cyan">
                  {bookings.length}
                </p>
              </div>
              <div className="glass-panel rounded-2xl p-5">
                <p className="text-xs text-slate-400">Total Transaksi</p>
                <p className="mt-2 font-display text-2xl font-extrabold text-gradient-neon">
                  {formatIDR(totalSpent)}
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="mb-6 flex flex-wrap gap-2 border-b border-white/10 pb-3">
              <button
                type="button"
                onClick={() => setTab("bookings")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  tab === "bookings"
                    ? "bg-neon-purple text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Calendar className="h-4 w-4" />
                Booking & Transaksi
              </button>
              <button
                type="button"
                onClick={() => setTab("notifications")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  tab === "notifications"
                    ? "bg-neon-purple text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Bell className="h-4 w-4" />
                Notifikasi ({notifications.filter((n) => !n.is_read).length})
              </button>
              <button
                type="button"
                onClick={() => setTab("profile")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  tab === "profile"
                    ? "bg-neon-purple text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <User className="h-4 w-4" />
                Profil Saya
              </button>
            </div>

            {/* BOOKINGS TAB */}
            {tab === "bookings" && (
              <div className="space-y-4">
                {bookings.length === 0 ? (
                  <div className="glass-panel rounded-2xl p-10 text-center">
                    <p className="text-slate-300">Anda belum memiliki riwayat booking.</p>
                    <Link
                      href="/rooms"
                      className="mt-4 inline-block rounded-xl bg-neon-purple px-5 py-2.5 text-sm font-semibold text-white"
                    >
                      Pilih Ruangan Sekarang
                    </Link>
                  </div>
                ) : (
                  bookings.map((b) => {
                    const payment = b.payments?.[0];
                    return (
                      <div
                        key={b.id}
                        className="glass-panel flex flex-col justify-between gap-5 rounded-2xl p-6 md:flex-row md:items-center"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-sm font-bold text-neon-cyan">
                              {b.booking_code}
                            </span>
                            <StatusBadge status={b.status} />
                          </div>
                          <h3 className="font-display text-lg font-bold text-white">
                            {b.rooms?.name || "Ruangan PLAYZONE"}
                          </h3>
                          <p className="text-sm text-slate-300">
                            {formatDateID(b.booking_date)} •{" "}
                            {formatTimeRange(b.start_hour, b.duration_hours)}
                          </p>
                          {payment && (
                            <p className="text-xs text-slate-400">
                              Order ID: <span className="font-mono">{payment.order_id}</span> • Status Midtrans:{" "}
                              <span className="uppercase text-slate-200">{payment.transaction_status}</span>
                            </p>
                          )}
                          {b.rejection_reason && (
                            <p className="text-xs text-rose-400">
                              Alasan penolakan: {b.rejection_reason}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col items-start gap-3 md:items-end">
                          <p className="font-display text-xl font-extrabold text-gradient-neon">
                            {formatIDR(b.total_price)}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {b.status === "Pending Payment" && (
                              <>
                                <Link
                                  href={`/payment/${b.id}`}
                                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2 text-xs font-bold text-white"
                                >
                                  <CreditCard className="h-3.5 w-3.5" />
                                  Bayar Sekarang
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => handleCancelBooking(b.id)}
                                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/15"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Batalkan
                                </button>
                              </>
                            )}
                            {b.status !== "Pending Payment" && (
                              <Link
                                href={`/payment/${b.id}`}
                                className="rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
                              >
                                Detail Transaksi
                              </Link>
                            )}
                            {b.status === "Completed" && (
                              <button
                                type="button"
                                onClick={() => setReviewBookingId(b.id)}
                                className="inline-flex items-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25"
                              >
                                <Star className="h-3.5 w-3.5" />
                                Beri Ulasan
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* NOTIFICATIONS TAB */}
            {tab === "notifications" && (
              <div className="glass-panel divide-y divide-white/10 rounded-2xl">
                {notifications.length === 0 ? (
                  <p className="p-8 text-center text-sm text-slate-400">
                    Belum ada notifikasi.
                  </p>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`flex items-start justify-between gap-4 p-5 ${
                        !n.is_read ? "bg-neon-purple/10" : ""
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold text-white">{n.title}</p>
                        <p className="mt-1 text-sm text-slate-300">{n.message}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(n.created_at).toLocaleString("id-ID")}
                        </p>
                      </div>
                      {!n.is_read && (
                        <button
                          type="button"
                          onClick={() => handleMarkNotificationRead(n.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/10"
                        >
                          <CheckCheck className="h-3.5 w-3.5" />
                          Tandai Dibaca
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* PROFILE TAB */}
            {tab === "profile" && (
              <form
                onSubmit={handleUpdateProfile}
                className="glass-panel max-w-xl space-y-4 rounded-2xl p-6"
              >
                <h2 className="font-display text-lg font-bold text-white">
                  Pengaturan Profil Akun
                </h2>
                {feedback && (
                  <p className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300">
                    {feedback}
                  </p>
                )}
                <div>
                  <label className="mb-1.5 block text-xs text-slate-400">Email</label>
                  <input
                    type="text"
                    disabled
                    value={profile?.email || ""}
                    className="w-full rounded-xl border border-white/10 bg-obsidian/60 px-4 py-2.5 text-sm text-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-300">
                    Nomor HP / WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-6 py-2.5 text-sm font-bold text-white"
                >
                  {savingProfile ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </form>
            )}

            {/* Review Modal */}
            {reviewBookingId && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
                <form
                  onSubmit={handleSubmitReview}
                  className="glass-panel neon-border-purple w-full max-w-md space-y-4 rounded-2xl p-6"
                >
                  <h3 className="font-display text-lg font-bold text-white">
                    Beri Ulasan Ruangan
                  </h3>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-300">
                      Rating (1 - 5)
                    </label>
                    <select
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2.5 text-sm text-white"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Bintang
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-300">
                      Komentar Anda
                    </label>
                    <textarea
                      required
                      minLength={5}
                      rows={3}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Bagaimana pengalaman gaming Anda di ruangan ini?"
                      className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setReviewBookingId(null)}
                      className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-slate-300"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="rounded-xl bg-neon-purple px-4 py-2 text-xs font-bold text-white"
                    >
                      {submittingReview ? "Mengirim..." : "Kirim Ulasan"}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
