import React from "react";
import Link from "next/link";
import { Gamepad2, MapPin, Phone, Mail, Clock } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-obsidian/90">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue shadow-neon-purple">
                <Gamepad2 className="h-5 w-5 text-white" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-widest text-white">
                PLAY<span className="text-gradient-neon">ZONE</span>
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Premium Private PlayStation Gaming Lounge dengan standar layar 4K 120Hz OLED, audio Dolby Atmos, dan sistem reservasi online instan.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">
              Navigasi
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/" className="transition hover:text-neon-violet">
                  Beranda
                </Link>
              </li>
              <li>
                <Link href="/rooms" className="transition hover:text-neon-violet">
                  Katalog Ruangan
                </Link>
              </li>
              <li>
                <Link href="/#facilities" className="transition hover:text-neon-violet">
                  Fasilitas & Hardware
                </Link>
              </li>
              <li>
                <Link href="/#how-to-book" className="transition hover:text-neon-violet">
                  Cara Booking
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-neon-violet">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">
              Kategori Ruangan
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/rooms?category=Regular%20Room"
                  className="transition hover:text-neon-blue"
                >
                  Regular Room
                </Link>
              </li>
              <li>
                <Link
                  href="/rooms?category=VIP%20Room"
                  className="transition hover:text-neon-purple"
                >
                  VIP Room
                </Link>
              </li>
              <li>
                <Link
                  href="/rooms?category=Simulator%20Room"
                  className="transition hover:text-neon-cyan"
                >
                  Simulator Room
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">
              Lokasi & Operasional
            </h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-neon-violet" />
                <span>Jl. Senopati Raya No. 88, Jakarta Selatan</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-neon-blue" />
                <span>Setiap Hari: 10:00 – 24:00 WIB</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-neon-cyan" />
                <span>+62 812-9000-7788</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-neon-violet" />
                <span>concierge@playzone.id</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} PLAYZONE Gaming Lounge. All rights reserved.</p>
          <p>Powered by Next.js, Supabase & Midtrans Snap</p>
        </div>
      </div>
    </footer>
  );
}
