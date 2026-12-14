"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, Loader2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RoomCard } from "@/components/RoomCard";
import type { Room } from "@/types/database";

const CATEGORIES = ["Semua", "Regular Room", "VIP Room", "Simulator Room"] as const;

function RoomsCatalogContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") || "Semua";

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<string>(initialCategory);
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [search, setSearch] = useState<string>("");

  const fetchRooms = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== "Semua") params.set("category", category);
      if (maxPrice) params.set("maxPrice", maxPrice);
      if (search.trim()) params.set("q", search.trim());

      const res = await fetch(`/api/rooms?${params.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        setRooms(json.data || []);
      }
    } catch {
      setRooms([]);
    } finally {
      setLoading(false);
    }
  }, [category, maxPrice, search]);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10">
          <span className="text-xs font-bold uppercase tracking-widest text-neon-violet">
            PLAYZONE Arena
          </span>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Katalog Ruangan PlayStation
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Temukan ruangan gaming terbaik sesuai jumlah pemain, tipe konsol, dan pengalaman yang Anda inginkan.
          </p>
        </div>

        {/* Filters */}
        <div className="glass-panel mb-10 rounded-2xl p-5">
          <div className="grid gap-4 md:grid-cols-12">
            {/* Search */}
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama ruangan atau spesifikasi..."
                className="w-full rounded-xl border border-white/10 bg-obsidian py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-500 focus:border-neon-purple focus:outline-none"
              />
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap items-center gap-2 md:col-span-5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    category === cat
                      ? "bg-gradient-to-r from-neon-purple to-neon-blue text-white shadow-neon-purple"
                      : "border border-white/10 bg-obsidian text-slate-300 hover:border-white/25"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Max Price */}
            <div className="relative md:col-span-2">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-obsidian py-2.5 pl-9 pr-3 text-xs font-medium text-white focus:border-neon-blue focus:outline-none"
              >
                <option value="">Semua Harga</option>
                <option value="60000">≤ Rp 60.000/jam</option>
                <option value="125000">≤ Rp 125.000/jam</option>
                <option value="160000">≤ Rp 160.000/jam</option>
              </select>
            </div>
          </div>
        </div>

        {/* Rooms Grid */}
        {loading ? (
          <div className="flex min-h-[300px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-neon-violet" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="glass-panel rounded-2xl p-12 text-center">
            <p className="text-base font-semibold text-white">
              Tidak ada ruangan yang cocok dengan filter Anda.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategory("Semua");
                setMaxPrice("");
                setSearch("");
              }}
              className="mt-4 rounded-xl bg-neon-purple/20 px-4 py-2 text-sm font-semibold text-purple-300 hover:bg-neon-purple/30"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function RoomsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-void">
          <Loader2 className="h-8 w-8 animate-spin text-neon-violet" />
        </div>
      }
    >
      <RoomsCatalogContent />
    </Suspense>
  );
}
