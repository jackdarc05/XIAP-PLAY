import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Users, Cpu, Monitor, CheckCircle2, Star } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RoomBookingClient } from "@/components/RoomBookingClient";
import { createClient } from "@/lib/supabase/server";
import { formatIDR } from "@/lib/utils";
import type { Room, Review } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function RoomDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: roomData } = await supabase
    .from("rooms")
    .select("*, room_facilities(*)")
    .eq("id", id)
    .single();

  if (!roomData) {
    notFound();
  }

  const room = roomData as Room;

  const { data: reviewsData } = await supabase
    .from("reviews")
    .select("*, profiles(full_name, avatar_url)")
    .eq("room_id", room.id)
    .order("created_at", { ascending: false })
    .limit(6);

  const reviews = (reviewsData as Review[]) || [];
  const gallery =
    room.gallery_urls && room.gallery_urls.length > 0
      ? room.gallery_urls
      : [room.image_url];

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          href="/rooms"
          className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Katalog Ruangan</span>
        </Link>

        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Gallery & Details */}
          <div className="space-y-8 lg:col-span-7">
            {/* Gallery */}
            <div className="space-y-3">
              <div className="glass-panel overflow-hidden rounded-3xl p-2">
                <img
                  src={room.image_url || "/images/rooms/room-regular.svg"}
                  alt={room.name}
                  className="aspect-[16/10] w-full rounded-2xl object-cover"
                />
              </div>
              {gallery.length > 1 && (
                <div className="grid grid-cols-3 gap-3">
                  {gallery.map((imgUrl, idx) => (
                    <div
                      key={idx}
                      className="glass-panel overflow-hidden rounded-xl p-1"
                    >
                      <img
                        src={imgUrl}
                        alt={`${room.name} ${idx + 1}`}
                        className="aspect-[16/10] w-full rounded-lg object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Room Info */}
            <div className="glass-panel rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="rounded-full border border-neon-purple/40 bg-neon-purple/15 px-3 py-1 text-xs font-semibold text-purple-300">
                  {room.category}
                </span>
                <span className="text-sm font-bold text-gradient-neon">
                  {formatIDR(room.price_per_hour)} / jam
                </span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-extrabold text-white">
                {room.name}
              </h1>
              <p className="mt-4 leading-relaxed text-slate-300">
                {room.description}
              </p>

              {/* Hardware Specs */}
              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-obsidian p-4">
                  <Users className="mb-2 h-5 w-5 text-neon-blue" />
                  <p className="text-xs text-slate-400">Kapasitas</p>
                  <p className="text-sm font-bold text-white">
                    Maks. {room.capacity} Pemain
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-obsidian p-4">
                  <Cpu className="mb-2 h-5 w-5 text-neon-violet" />
                  <p className="text-xs text-slate-400">Konsol</p>
                  <p className="text-sm font-bold text-white">{room.console_type}</p>
                </div>
                <div className="rounded-xl border border-white/10 bg-obsidian p-4">
                  <Monitor className="mb-2 h-5 w-5 text-neon-cyan" />
                  <p className="text-xs text-slate-400">Layar</p>
                  <p className="text-sm font-bold text-white">{room.tv_spec}</p>
                </div>
              </div>

              {/* Facilities */}
              {room.room_facilities && room.room_facilities.length > 0 && (
                <div className="mt-8 border-t border-white/10 pt-6">
                  <h2 className="font-display text-lg font-bold text-white">
                    Fasilitas Ruangan
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {room.room_facilities.map((fac) => (
                      <div
                        key={fac.id}
                        className="flex items-start gap-3 rounded-xl border border-white/5 bg-white/5 p-3.5"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <div>
                          <p className="text-sm font-semibold text-white">
                            {fac.name}
                          </p>
                          {fac.description && (
                            <p className="text-xs text-slate-400">
                              {fac.description}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Room Reviews */}
            <div className="glass-panel rounded-2xl p-6 sm:p-8">
              <h2 className="font-display text-lg font-bold text-white">
                Ulasan Pelanggan ({reviews.length})
              </h2>
              {reviews.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">
                  Belum ada ulasan untuk ruangan ini. Jadilah yang pertama memberikan ulasan setelah sesi selesai!
                </p>
              ) : (
                <div className="mt-4 space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-xl border border-white/10 bg-obsidian p-4"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-white">
                          {rev.profiles?.full_name || "Pelanggan PLAYZONE"}
                        </span>
                        <div className="flex items-center gap-1 text-amber-400">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-300">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Booking Widget */}
          <div className="lg:col-span-5">
            <RoomBookingClient room={room} />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
