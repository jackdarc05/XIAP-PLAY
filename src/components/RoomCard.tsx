import React from "react";
import Link from "next/link";
import { Users, Monitor, Cpu, ArrowRight, Sparkles } from "lucide-react";
import { formatIDR } from "@/lib/utils";
import type { Room } from "@/types/database";

export function RoomCard({ room }: { room: Room }) {
  const categoryColors =
    room.category === "VIP Room"
      ? "border-neon-purple/40 bg-neon-purple/15 text-purple-300"
      : room.category === "Simulator Room"
      ? "border-cyan-500/40 bg-cyan-500/15 text-cyan-300"
      : "border-neon-blue/40 bg-neon-blue/15 text-blue-300";

  const statusBadge =
    room.status === "available"
      ? {
          label: "Tersedia",
          cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        }
      : room.status === "maintenance"
      ? {
          label: "Maintenance",
          cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        }
      : {
          label: "Nonaktif",
          cls: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
        };

  return (
    <div className="group glass-panel flex flex-col overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-1 hover:border-neon-purple/45 hover:shadow-neon-combo">
      {/* Image */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-obsidian">
        <img
          src={room.image_url || "/images/rooms/room-regular.svg"}
          alt={room.name}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-void via-transparent to-transparent" />

        <div className="absolute left-4 top-4 flex items-center gap-2">
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold backdrop-blur-md ${categoryColors}`}
          >
            {room.category}
          </span>
          {room.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-200 backdrop-blur-md">
              <Sparkles className="h-3 w-3" /> Unggulan
            </span>
          )}
        </div>

        <span
          className={`absolute right-4 top-4 rounded-full border px-2.5 py-1 text-xs font-semibold backdrop-blur-md ${statusBadge.cls}`}
        >
          {statusBadge.label}
        </span>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-2 flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-white">
            {room.name}
          </h3>
          <div className="text-right">
            <p className="text-lg font-extrabold text-gradient-neon">
              {formatIDR(room.price_per_hour)}
            </p>
            <p className="text-[11px] text-slate-400">/ jam</p>
          </div>
        </div>

        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-400">
          {room.description}
        </p>

        {/* Specs */}
        <div className="mb-4 grid grid-cols-2 gap-2 text-xs text-slate-300">
          <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
            <Users className="h-3.5 w-3.5 text-neon-blue" />
            <span>Maks. {room.capacity} orang</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
            <Cpu className="h-3.5 w-3.5 text-neon-violet" />
            <span className="truncate">{room.console_type}</span>
          </div>
          <div className="col-span-2 flex items-center gap-1.5 rounded-lg bg-white/5 px-2.5 py-1.5">
            <Monitor className="h-3.5 w-3.5 text-neon-cyan" />
            <span className="truncate">{room.tv_spec}</span>
          </div>
        </div>

        {/* Facilities pills */}
        {room.room_facilities && room.room_facilities.length > 0 && (
          <div className="mb-5 flex flex-wrap gap-1.5">
            {room.room_facilities.slice(0, 3).map((fac) => (
              <span
                key={fac.id}
                className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-300"
              >
                {fac.name}
              </span>
            ))}
            {room.room_facilities.length > 3 && (
              <span className="rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] text-slate-400">
                +{room.room_facilities.length - 3} lainnya
              </span>
            )}
          </div>
        )}

        {/* Buttons */}
        <div className="mt-auto grid grid-cols-2 gap-3 pt-2">
          <Link
            href={`/rooms/${room.id}`}
            className="rounded-xl border border-white/15 bg-white/5 py-2.5 text-center text-sm font-semibold text-slate-200 transition hover:border-white/30 hover:bg-white/10"
          >
            Detail
          </Link>
          <Link
            href={`/rooms/${room.id}#booking-panel`}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold text-white transition ${
              room.status === "available"
                ? "bg-gradient-to-r from-neon-purple to-neon-blue shadow-neon-purple hover:opacity-90"
                : "pointer-events-none bg-zinc-700 opacity-50"
            }`}
          >
            <span>Booking</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
