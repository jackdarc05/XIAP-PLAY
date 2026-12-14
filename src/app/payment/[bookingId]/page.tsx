"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Script from "next/script";
import {
  CreditCard,
  Clock,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StatusBadge } from "@/components/StatusBadge";
import { createClient } from "@/lib/supabase/client";
import { formatIDR, formatTimeRange, formatDateID } from "@/lib/utils";
import type { Booking } from "@/types/database";

declare global {
  interface Window {
    snap?: {
      pay: (
        token: string,
        callbacks?: {
          onSuccess?: (result: unknown) => void;
          onPending?: (result: unknown) => void;
          onError?: (result: unknown) => void;
          onClose?: () => void;
        }
      ) => void;
    };
  }
}

export default function PaymentPage() {
  const params = useParams<{ bookingId: string }>();
  const router = useRouter();
  const bookingId = params.bookingId;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [creatingSnap, setCreatingSnap] = useState(false);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const snapScriptUrl =
    process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";

  const fetchBooking = useCallback(async () => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, { cache: "no-store" });
      if (res.status === 401) {
        router.push(`/login?redirect=/payment/${bookingId}`);
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Booking tidak ditemukan.");
      } else {
        setBooking(json.data);
      }
    } catch {
      setError("Gagal memuat detail pembayaran.");
    } finally {
      setLoading(false);
    }
  }, [bookingId, router]);

  useEffect(() => {
    fetchBooking();

    const supabase = createClient();
    const channel = supabase
      .channel(`booking:${bookingId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
          filter: `id=eq.${bookingId}`,
        },
        () => {
          fetchBooking();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId, fetchBooking]);

  // Countdown timer for Pending Payment
  useEffect(() => {
    if (!booking || booking.status !== "Pending Payment") {
      setSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor(
          (new Date(booking.payment_deadline).getTime() - Date.now()) / 1000
        )
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [booking]);

  const handlePayNow = async () => {
    if (!booking) return;
    setError("");
    setInfoMessage("");
    setCreatingSnap(true);

    try {
      const res = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id }),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Gagal memproses pembayaran Midtrans.");
        return;
      }

      const { snapToken, redirectUrl } = json.data;

      if (window.snap && snapToken) {
        window.snap.pay(snapToken, {
          onSuccess: () => {
            setInfoMessage(
              "Pembayaran berhasil diproses di Midtrans! Menunggu konfirmasi webhook server..."
            );
            fetchBooking();
          },
          onPending: () => {
            setInfoMessage(
              "Instruksi pembayaran telah dibuat. Selesaikan pembayaran sebelum batas waktu berakhir."
            );
            fetchBooking();
          },
          onError: () => {
            setError("Pembayaran gagal atau ditolak oleh Midtrans.");
            fetchBooking();
          },
          onClose: () => {
            fetchBooking();
          },
        });
      } else if (redirectUrl) {
        window.open(redirectUrl, "_blank", "noopener,noreferrer");
        setInfoMessage(
          "Popup Snap tidak tersedia, halaman pembayaran Midtrans dibuka di tab baru."
        );
      }
    } catch {
      setError("Terjadi kesalahan saat menghubungi server pembayaran.");
    } finally {
      setCreatingSnap(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const latestPayment = booking?.payments?.[0];

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Script
        src={snapScriptUrl}
        data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || ""}
        strategy="afterInteractive"
      />
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/dashboard/customer"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>

        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-neon-violet" />
          </div>
        ) : !booking ? (
          <div className="glass-panel rounded-2xl p-8 text-center">
            <p className="text-rose-400">{error || "Data booking tidak ditemukan."}</p>
          </div>
        ) : (
          <div className="grid gap-8 md:grid-cols-12">
            {/* Booking Summary */}
            <div className="space-y-6 md:col-span-7">
              <div className="glass-panel rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <div>
                    <p className="text-xs text-slate-400">Kode Booking</p>
                    <p className="font-display text-xl font-extrabold text-white">
                      {booking.booking_code}
                    </p>
                  </div>
                  <StatusBadge status={booking.status} />
                </div>

                <div className="mt-5 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Ruangan</span>
                    <span className="font-semibold text-white">
                      {booking.rooms?.name} ({booking.rooms?.category})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tanggal Main</span>
                    <span className="font-semibold text-white">
                      {formatDateID(booking.booking_date)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Jam & Durasi</span>
                    <span className="font-semibold text-white">
                      {formatTimeRange(booking.start_hour, booking.duration_hours)} ({booking.duration_hours} jam)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tarif per Jam</span>
                    <span className="text-slate-200">
                      {formatIDR(booking.price_per_hour_snapshot)}
                    </span>
                  </div>
                  {booking.notes && (
                    <div className="rounded-xl bg-obsidian p-3 text-xs text-slate-300">
                      <span className="font-semibold text-slate-400">Catatan: </span>
                      {booking.notes}
                    </div>
                  )}
                </div>
              </div>

              {/* Transaction Info */}
              {latestPayment && (
                <div className="glass-panel rounded-2xl p-6">
                  <h2 className="font-display text-base font-bold text-white">
                    Informasi Transaksi Midtrans
                  </h2>
                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Order ID</span>
                      <span className="font-mono text-slate-200">
                        {latestPayment.order_id}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Status Transaksi</span>
                      <span className="font-semibold uppercase text-neon-cyan">
                        {latestPayment.transaction_status}
                      </span>
                    </div>
                    {latestPayment.payment_type && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Metode Pembayaran</span>
                        <span className="uppercase text-slate-200">
                          {latestPayment.payment_type}
                        </span>
                      </div>
                    )}
                    {latestPayment.paid_at && (
                      <div className="flex justify-between">
                        <span className="text-slate-400">Waktu Lunas</span>
                        <span className="text-emerald-400">
                          {new Date(latestPayment.paid_at).toLocaleString("id-ID")}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Payment Action Panel */}
            <div className="md:col-span-5">
              <div className="glass-panel neon-border-purple rounded-2xl p-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-neon-violet">
                  Ringkasan Pembayaran
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold text-gradient-neon">
                  {formatIDR(booking.total_price)}
                </p>

                {booking.status === "Pending Payment" && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                    <Clock className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      Sisa waktu bayar:{" "}
                      <strong className="font-mono">
                        {String(mins).padStart(2, "0")}:
                        {String(secs).padStart(2, "0")}
                      </strong>
                    </span>
                  </div>
                )}

                {error && (
                  <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {infoMessage && (
                  <div className="mt-4 rounded-xl border border-blue-500/40 bg-blue-500/10 p-3 text-xs text-blue-200">
                    {infoMessage}
                  </div>
                )}

                <div className="mt-6 space-y-3">
                  {booking.status === "Pending Payment" && (
                    <button
                      type="button"
                      onClick={handlePayNow}
                      disabled={creatingSnap || secondsLeft === 0}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue py-3.5 text-sm font-bold text-white shadow-neon-purple transition hover:opacity-95 disabled:opacity-50"
                    >
                      {creatingSnap ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Membuat Token Snap...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="h-4 w-4" />
                          <span>Bayar Sekarang</span>
                        </>
                      )}
                    </button>
                  )}

                  {latestPayment?.snap_redirect_url &&
                    booking.status === "Pending Payment" && (
                      <a
                        href={latestPayment.snap_redirect_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Buka Halaman Pembayaran Midtrans</span>
                      </a>
                    )}

                  <button
                    type="button"
                    onClick={fetchBooking}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-obsidian py-2.5 text-xs font-medium text-slate-300 hover:border-white/25 hover:text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Refresh Status Pembayaran</span>
                  </button>
                </div>

                <div className="mt-5 flex items-start gap-2 border-t border-white/10 pt-4 text-[11px] text-slate-400">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>
                    Status pembayaran diperbarui otomatis melalui webhook resmi Midtrans (Signature SHA-512 terverifikasi).
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
