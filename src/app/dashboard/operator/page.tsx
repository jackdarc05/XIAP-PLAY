"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CheckCircle2,
  XCircle,
  Play,
  Flag,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { StatusBadge } from "@/components/StatusBadge";
import { formatIDR, formatTimeRange, formatDateID } from "@/lib/utils";
import type { Booking } from "@/types/database";

export default function OperatorDashboardPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setBookings(json.data || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleStatusChange = async (
    bookingId: string,
    status: "Confirmed" | "Rejected" | "In Progress" | "Completed"
  ) => {
    let rejectionReason = "";
    if (status === "Rejected") {
      rejectionReason = prompt("Masukkan alasan penolakan booking:") || "";
      if (!rejectionReason.trim()) return;
    }

    setProcessingId(bookingId);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, rejectionReason }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal memperbarui status booking.");
      } else {
        await loadBookings();
      }
    } finally {
      setProcessingId(null);
    }
  };

  const filtered = bookings.filter((b) =>
    statusFilter === "ALL" ? true : b.status === statusFilter
  );

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-neon-cyan">
              Operator Console
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold text-white">
              Manajemen Booking & Check-In
            </h1>
          </div>
          <button
            type="button"
            onClick={loadBookings}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface px-4 py-2.5 text-xs font-semibold text-white hover:border-neon-cyan"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh Data
          </button>
        </div>

        {/* Status Filters */}
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            "ALL",
            "Waiting Approval",
            "Pending Payment",
            "Confirmed",
            "In Progress",
            "Completed",
            "Rejected",
          ].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                statusFilter === st
                  ? "bg-gradient-to-r from-neon-purple to-neon-blue text-white"
                  : "border border-white/10 bg-surface text-slate-300"
              }`}
            >
              {st === "ALL" ? "Semua" : st}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-neon-cyan" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="glass-panel rounded-2xl p-10 text-center text-sm text-slate-400">
            Tidak ada data booking pada filter ini.
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((b) => {
              const payment = b.payments?.[0];
              const busy = processingId === b.id;
              return (
                <div
                  key={b.id}
                  className="glass-panel flex flex-col justify-between gap-5 rounded-2xl p-6 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-mono text-sm font-bold text-neon-cyan">
                        {b.booking_code}
                      </span>
                      <StatusBadge status={b.status} />
                    </div>
                    <h3 className="font-display text-lg font-bold text-white">
                      {b.rooms?.name} — {formatIDR(b.total_price)}
                    </h3>
                    <p className="text-sm text-slate-300">
                      Pelanggan:{" "}
                      <strong>{b.profiles?.full_name || "Customer"}</strong> (
                      {b.profiles?.email} • {b.profiles?.phone || "-"})
                    </p>
                    <p className="text-xs text-slate-400">
                      Jadwal: {formatDateID(b.booking_date)} •{" "}
                      {formatTimeRange(b.start_hour, b.duration_hours)}
                    </p>
                    {payment && (
                      <p className="text-xs text-slate-400">
                        Pembayaran: <span className="font-mono">{payment.order_id}</span> •{" "}
                        <span className="uppercase text-emerald-300">
                          {payment.transaction_status}
                        </span>{" "}
                        ({payment.payment_type || "Midtrans"})
                      </p>
                    )}
                  </div>

                  {/* Operator Actions */}
                  <div className="flex flex-wrap items-center gap-2">
                    {(b.status === "Waiting Approval" || b.status === "Paid") && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(b.id, "Confirmed")}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Setujui Booking
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusChange(b.id, "Rejected")}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                        >
                          <XCircle className="h-4 w-4" />
                          Tolak
                        </button>
                      </>
                    )}

                    {b.status === "Confirmed" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange(b.id, "In Progress")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-neon-purple px-4 py-2 text-xs font-bold text-white hover:opacity-90"
                      >
                        <Play className="h-4 w-4" />
                        Mulai Sesi (Check-In)
                      </button>
                    )}

                    {b.status === "In Progress" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusChange(b.id, "Completed")}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-bold text-white hover:bg-cyan-500"
                      >
                        <Flag className="h-4 w-4" />
                        Selesaikan Sesi
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
