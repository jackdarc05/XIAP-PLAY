"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CreditCard,
} from "lucide-react";
import { formatIDR, formatHour, formatTimeRange, getJakartaTodayString } from "@/lib/utils";
import type { Room } from "@/types/database";

interface BookedSlot {
  start_hour: number;
  duration_hours: number;
  status: string;
}

const OPERATING_HOURS = Array.from({ length: 14 }, (_, i) => i + 10); // 10:00 - 23:00

export function RoomBookingClient({ room }: { room: Room }) {
  const router = useRouter();
  const todayStr = getJakartaTodayString();

  const [bookingDate, setBookingDate] = useState(todayStr);
  const [startHour, setStartHour] = useState<number>(14);
  const [durationHours, setDurationHours] = useState<number>(2);
  const [notes, setNotes] = useState("");
  const [bookedSlots, setBookedSlots] = useState<BookedSlot[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const fetchAvailability = useCallback(async () => {
    setLoadingSlots(true);
    try {
      const res = await fetch(
        `/api/bookings/availability?roomId=${room.id}&date=${bookingDate}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = await res.json();
        setBookedSlots(json.data || []);
      }
    } catch {
      setBookedSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, [room.id, bookingDate]);

  useEffect(() => {
    fetchAvailability();
  }, [fetchAvailability]);

  const isHourOccupied = (hour: number): boolean => {
    return bookedSlots.some(
      (slot) => hour >= slot.start_hour && hour < slot.start_hour + slot.duration_hours
    );
  };

  const isRangeValid = (): boolean => {
    if (startHour + durationHours > 24) return false;
    for (let h = startHour; h < startHour + durationHours; h++) {
      if (isHourOccupied(h)) return false;
    }
    return true;
  };

  const maxAllowedDuration = Math.min(8, 24 - startHour);
  const totalPricePreview = room.price_per_hour * durationHours;
  const validRange = isRangeValid();

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validRange) {
      setError("Slot jam yang dipilih bertabrakan dengan jadwal yang sudah terisi atau melebihi jam tutup (24:00 WIB).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          roomId: room.id,
          bookingDate,
          startHour,
          durationHours,
          notes,
        }),
      });

      const json = await res.json();

      if (res.status === 401) {
        router.push(`/login?redirect=/rooms/${room.id}`);
        return;
      }

      if (!res.ok) {
        setError(json.error || "Gagal membuat booking.");
        await fetchAvailability();
        return;
      }

      router.push(`/payment/${json.data.id}`);
    } catch {
      setError("Terjadi kesalahan jaringan. Silakan coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      id="booking-panel"
      onSubmit={handleBookingSubmit}
      className="glass-panel neon-border-purple sticky top-24 rounded-2xl p-6"
    >
      <div className="mb-5 flex items-baseline justify-between border-b border-white/10 pb-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-neon-violet">
            Reservasi Online
          </span>
          <h2 className="mt-1 font-display text-xl font-bold text-white">
            Atur Jadwal Main
          </h2>
        </div>
        <div className="text-right">
          <p className="text-xl font-extrabold text-gradient-neon">
            {formatIDR(room.price_per_hour)}
          </p>
          <p className="text-xs text-slate-400">per jam</p>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-5">
        {/* Date Picker */}
        <div>
          <label className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300">
            <Calendar className="h-4 w-4 text-neon-blue" />
            Pilih Tanggal
          </label>
          <input
            type="date"
            min={todayStr}
            value={bookingDate}
            onChange={(e) => setBookingDate(e.target.value)}
            required
            className="w-full rounded-xl border border-white/15 bg-obsidian px-4 py-2.5 text-sm text-white focus:border-neon-purple focus:outline-none"
          />
        </div>

        {/* Live Slot Availability Grid */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Clock className="h-4 w-4 text-neon-cyan" />
              Pilih Jam Mulai (WIB)
            </label>
            {loadingSlots && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-neon-violet" />
            )}
          </div>

          <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
            {OPERATING_HOURS.map((hour) => {
              const occupied = isHourOccupied(hour);
              const selected = startHour === hour;
              return (
                <button
                  key={hour}
                  type="button"
                  disabled={occupied}
                  onClick={() => {
                    setStartHour(hour);
                    if (hour + durationHours > 24) {
                      setDurationHours(Math.max(1, 24 - hour));
                    }
                  }}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    occupied
                      ? "cursor-not-allowed border-rose-500/20 bg-rose-500/10 text-rose-400/50 line-through"
                      : selected
                      ? "border-neon-purple bg-gradient-to-r from-neon-purple to-neon-blue text-white shadow-neon-purple"
                      : "border-white/10 bg-obsidian text-slate-300 hover:border-neon-blue/50 hover:text-white"
                  }`}
                >
                  {formatHour(hour)}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">
            Slot tercoret berarti sudah dipesan atau sedang menunggu pembayaran pelanggan lain.
          </p>
        </div>

        {/* Duration */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-300">
            Durasi Bermain (Jam)
          </label>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((dur) => {
              const disabled = dur > maxAllowedDuration;
              return (
                <button
                  key={dur}
                  type="button"
                  disabled={disabled}
                  onClick={() => setDurationHours(dur)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    disabled
                      ? "cursor-not-allowed border-white/5 bg-white/5 text-slate-600"
                      : durationHours === dur
                      ? "border-neon-blue bg-neon-blue/25 text-white"
                      : "border-white/10 bg-obsidian text-slate-300 hover:border-white/25"
                  }`}
                >
                  {dur} Jam
                </button>
              );
            })}
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="mb-2 block text-xs font-semibold text-slate-300">
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Contoh: Siapkan game EA FC 25 dan 4 stik..."
            className="w-full rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-neon-purple focus:outline-none"
          />
        </div>

        {/* Summary */}
        <div className="space-y-2 rounded-xl border border-white/10 bg-obsidian/90 p-4 text-sm">
          <div className="flex justify-between text-slate-400">
            <span>Waktu Sesi</span>
            <span className="font-semibold text-white">
              {formatTimeRange(startHour, durationHours)}
            </span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Estimasi Harga</span>
            <span className="font-bold text-gradient-neon">
              {formatIDR(totalPricePreview)}
            </span>
          </div>
          <div className="flex items-center gap-1.5 pt-1 text-[11px] text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Total final diverifikasi & dihitung otomatis oleh server</span>
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || room.status !== "available" || !validRange}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue py-3.5 text-sm font-bold text-white shadow-neon-purple transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memproses Booking...</span>
            </>
          ) : (
            <>
              <CreditCard className="h-4 w-4" />
              <span>Konfirmasi & Lanjut Pembayaran</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
