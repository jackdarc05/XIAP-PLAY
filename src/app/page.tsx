import React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Gamepad2,
  Tv,
  Wifi,
  Headphones,
  ShieldCheck,
  Zap,
  Clock,
  CreditCard,
  Star,
  CalendarCheck,
  Trophy,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RoomCard } from "@/components/RoomCard";
import { FaqAccordion } from "@/components/FaqAccordion";
import { createClient } from "@/lib/supabase/server";
import { getSupabasePublicKey } from "@/lib/supabase/config";
import type { Room, Review } from "@/types/database";

export const dynamic = "force-dynamic";

async function getHomeData(): Promise<{
  featuredRooms: Room[];
  reviews: Array<Review & { rooms?: { name: string } }>;
}> {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !getSupabasePublicKey()) {
      return { featuredRooms: [], reviews: [] };
    }
    const supabase = await createClient();

    const [{ data: rooms }, { data: reviews }] = await Promise.all([
      supabase
        .from("rooms")
        .select("*, room_facilities(*)")
        .eq("is_featured", true)
        .eq("status", "available")
        .order("price_per_hour", { ascending: true })
        .limit(3),
      supabase
        .from("reviews")
        .select("*, profiles(full_name, avatar_url), rooms(name)")
        .order("created_at", { ascending: false })
        .limit(3),
    ]);

    return {
      featuredRooms: (rooms as Room[]) || [],
      reviews: (reviews as Array<Review & { rooms?: { name: string } }>) || [],
    };
  } catch {
    return { featuredRooms: [], reviews: [] };
  }
}

const FACILITIES = [
  {
    icon: Gamepad2,
    title: "PlayStation 5 Pro & DualSense Edge",
    desc: "Seluruh ruangan dibekali konsol PS5 generasi terbaru dan controller wireless resmi dengan latensi nol.",
  },
  {
    icon: Tv,
    title: "4K 120Hz OLED & Mini-LED",
    desc: "Visual super tajam hingga 85 inci dengan dukungan VRR, HDR10, dan refresh rate 120Hz untuk game kompetitif.",
  },
  {
    icon: Headphones,
    title: "Audio Dolby Atmos & Akustik Privat",
    desc: "Ruangan kedap suara penuh dengan sistem surround 7.1 untuk pengalaman imersif tanpa gangguan luar.",
  },
  {
    icon: Wifi,
    title: "Dedicated Fiber 1 Gbps",
    desc: "Koneksi LAN & Wi-Fi 6 berkecepatan tinggi dengan ping super rendah untuk sesi multiplayer online.",
  },
  {
    icon: Sparkles,
    title: "Ambient RGB & Sofa Ergonomis",
    desc: "Atmosfer neon dark-lounge dengan recliner sofa kulit premium dan pencahayaan ambient yang bisa diatur.",
  },
  {
    icon: Trophy,
    title: "Racing Rig & PSVR2 Arena",
    desc: "Kokpit balap Direct Drive Force Feedback dan PlayStation VR2 untuk penggemar simulasi motorsport.",
  },
];

const ADVANTAGES = [
  {
    icon: ShieldCheck,
    title: "Anti Double-Booking",
    desc: "Sistem penguncian slot atomik di server & database menjamin jadwal ruangan Anda 100% aman.",
  },
  {
    icon: Zap,
    title: "Konfirmasi Real-Time",
    desc: "Notifikasi langsung masuk ke dashboard saat pembayaran diverifikasi dan ruangan siap digunakan.",
  },
  {
    icon: CreditCard,
    title: "Pembayaran Aman Midtrans",
    desc: "Dukung QRIS, Virtual Account Bank, GoPay, ShopeePay, hingga kartu kredit dengan enkripsi resmi.",
  },
  {
    icon: Clock,
    title: "Buka Setiap Hari 10:00–24:00",
    desc: "Fleksibel pilih durasi mulai 1 jam hingga 8 jam penuh bersama teman atau komunitas.",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Pilih Ruangan Favorit",
    desc: "Jelajahi kategori Regular, VIP Suite, atau Racing Simulator sesuai kapasitas dan budget.",
  },
  {
    num: "02",
    title: "Tentukan Jadwal & Durasi",
    desc: "Cek ketersediaan slot secara real-time di kalender, lalu pilih jam mulai dan durasi main.",
  },
  {
    num: "03",
    title: "Bayar via Midtrans Snap",
    desc: "Selesaikan pembayaran instan sebelum batas waktu 15 menit melalui metode favorit Anda.",
  },
  {
    num: "04",
    title: "Check-In & Main!",
    desc: "Tunjukkan kode booking Anda di resepsionis PLAYZONE dan langsung nikmati sesi gaming.",
  },
];

const DEFAULT_TESTIMONIALS = [
  {
    name: "Rizky Pratama",
    room: "Obsidian VIP Suite",
    rating: 5,
    comment:
      "Layar 75 inch OLED 120Hz-nya gila banget buat main EA FC 25 bareng tim. Ruangannya wangi, dingin, dan booking online-nya super praktis.",
  },
  {
    name: "Nadia Kusuma",
    room: "Apex GT Racing Rig",
    rating: 5,
    comment:
      "Pertama kali nyobain Gran Turismo 7 pakai PSVR2 dan Direct Drive steering wheel di PLAYZONE, berasa nyetir di sirkuit beneran!",
  },
  {
    name: "Dimas Wijaya",
    room: "Cyber Pod Alpha",
    rating: 5,
    comment:
      "Harga mahasiswa tapi kualitas lounge premium. Pembayaran QRIS langsung terkonfirmasi dan tidak pernah bentrok jadwal.",
  },
];

export default async function HomePage() {
  const { featuredRooms, reviews } = await getHomeData();

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-white/10 bg-grid-pattern">
        <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-neon-purple/25 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-96 w-96 rounded-full bg-neon-blue/20 blur-[120px]" />

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div className="space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-neon-purple/40 bg-neon-purple/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-purple-300">
              <Sparkles className="h-3.5 w-3.5 text-neon-violet" />
              Next-Gen Private PlayStation Lounge
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Level Up Your{" "}
              <span className="text-gradient-neon">Gaming Session</span>{" "}
              In Private Luxury
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Nikmati ruangan PlayStation 5 Pro privat dengan layar 4K 120Hz OLED, audio Dolby Atmos, dan kokpit racing simulator profesional. Pesan slot Anda secara online dalam hitungan detik.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/rooms"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-7 py-4 text-sm font-bold text-white shadow-neon-purple transition hover:scale-[1.02] hover:opacity-95"
              >
                <CalendarCheck className="h-5 w-5" />
                <span>Booking Sekarang</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/rooms"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-surface/80 px-6 py-4 text-sm font-semibold text-slate-200 transition hover:border-neon-blue/50 hover:text-white"
              >
                Lihat Katalog Ruangan
              </Link>
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-7">
              <div>
                <p className="font-display text-2xl font-extrabold text-white">4K 120Hz</p>
                <p className="text-xs text-slate-400">OLED & Mini-LED Display</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-gradient-neon">100%</p>
                <p className="text-xs text-slate-400">Private Soundproof Pods</p>
              </div>
              <div>
                <p className="font-display text-2xl font-extrabold text-white">Instan</p>
                <p className="text-xs text-slate-400">Midtrans Snap Checkout</p>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="relative">
            <div className="glass-panel neon-border-purple overflow-hidden rounded-3xl p-3">
              <img
                src="/images/rooms/hero-lounge.svg"
                alt="PLAYZONE Premium Gaming Lounge"
                className="w-full rounded-2xl object-cover"
              />
            </div>
            <div className="glass-panel absolute -bottom-5 left-6 right-6 hidden items-center justify-between rounded-2xl px-5 py-3.5 sm:flex">
              <div className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                <span className="text-xs font-semibold text-white">
                  Live Availability System Aktif
                </span>
              </div>
              <span className="text-xs font-medium text-neon-cyan">
                10:00 – 24:00 WIB
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED ROOMS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-neon-violet">
              Pilihan Terbaik
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Katalog Ruangan Unggulan
            </h2>
          </div>
          <Link
            href="/rooms"
            className="inline-flex items-center gap-2 text-sm font-semibold text-neon-cyan transition hover:underline"
          >
            <span>Lihat Semua Ruangan</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredRooms.length > 0 ? (
          <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
            {featuredRooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        ) : (
          <div className="glass-panel rounded-2xl p-10 text-center">
            <p className="text-base font-semibold text-white">
              Katalog ruangan akan tampil otomatis setelah koneksi Supabase & migrasi SQL dijalankan.
            </p>
            <p className="mt-2 text-sm text-slate-400">
              Jalankan file migrasi <code className="text-neon-cyan">supabase/migrations/001_initial_schema.sql</code> dan{" "}
              <code className="text-neon-cyan">002_seed_data.sql</code> di Supabase SQL Editor Anda.
            </p>
            <Link
              href="/rooms"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-neon-purple px-5 py-2.5 text-sm font-semibold text-white"
            >
              Buka Halaman Katalog
            </Link>
          </div>
        )}
      </section>

      {/* FACILITIES */}
      <section id="facilities" className="border-y border-white/10 bg-obsidian/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-neon-blue">
              Standar Flagship
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Fasilitas Premium PLAYZONE
            </h2>
            <p className="mt-3 text-sm text-slate-400 sm:text-base">
              Setiap detail ruangan dirancang untuk kenyamanan maksimal baik untuk mabar santai maupun turnamen kompetitif.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FACILITIES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="glass-panel rounded-2xl p-6 transition hover:border-neon-blue/40"
                >
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple/25 to-neon-blue/25 text-neon-cyan">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-400">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY PLAYZONE */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-neon-violet">
            Keunggulan Kami
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Kenapa Memilih PLAYZONE?
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {ADVANTAGES.map((adv) => {
            const Icon = adv.icon;
            return (
              <div
                key={adv.title}
                className="glass-panel rounded-2xl p-6 text-center transition hover:-translate-y-1 hover:border-neon-purple/40"
              >
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-neon-purple/15 text-neon-violet">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-base font-bold text-white">{adv.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {adv.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW TO BOOK */}
      <section id="how-to-book" className="border-y border-white/10 bg-obsidian/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-14 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-neon-cyan">
              Cepat & Transparan
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Cara Booking Ruangan
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {STEPS.map((step) => (
              <div
                key={step.num}
                className="glass-panel relative rounded-2xl p-6"
              >
                <span className="font-display text-3xl font-black text-gradient-neon">
                  {step.num}
                </span>
                <h3 className="mt-3 text-base font-bold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-neon-purple">
            Testimoni Gamer
          </span>
          <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Apa Kata Pelanggan Kami
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {(reviews.length > 0
            ? reviews.map((r) => ({
                name: r.profiles?.full_name || "Gamer PLAYZONE",
                room: r.rooms?.name || "Private Room",
                rating: r.rating,
                comment: r.comment,
              }))
            : DEFAULT_TESTIMONIALS
          ).map((item, index) => (
            <div key={index} className="glass-panel flex flex-col justify-between rounded-2xl p-6">
              <div>
                <div className="mb-3 flex items-center gap-1 text-amber-400">
                  {Array.from({ length: item.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm leading-relaxed text-slate-300">
                  &ldquo;{item.comment}&rdquo;
                </p>
              </div>
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-sm font-bold text-white">{item.name}</p>
                <p className="text-xs text-neon-cyan">{item.room}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-white/10 bg-obsidian/70 py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-neon-blue">
              Pusat Bantuan
            </span>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Pertanyaan yang Sering Diajukan
            </h2>
          </div>

          <FaqAccordion />
        </div>
      </section>

      <Footer />
    </div>
  );
}
