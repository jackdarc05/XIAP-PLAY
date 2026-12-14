"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "Bagaimana cara melakukan booking ruangan di PLAYZONE?",
    a: "Pilih ruangan yang Anda inginkan di halaman Katalog Ruangan, tentukan tanggal, jam mulai, dan durasi bermain, lalu klik Konfirmasi Booking. Setelah itu selesaikan pembayaran melalui Midtrans Snap (QRIS, Virtual Account, atau e-Wallet) dalam batas waktu 15 menit.",
  },
  {
    q: "Apakah bisa terjadi double booking di slot waktu yang sama?",
    a: "Tidak. PLAYZONE memeriksa ketersediaan secara real-time di backend dan menerapkan constraint database atomik sehingga dua pelanggan tidak mungkin memesan ruangan dan jam yang bentrok secara bersamaan.",
  },
  {
    q: "Apa perbedaan Regular Room, VIP Room, dan Simulator Room?",
    a: "Regular Room cocok untuk 2–4 pemain dengan TV 55\" 4K 120Hz. VIP Room menyediakan ruang privat lebih luas untuk 6–8 pemain dengan layar hingga 85\" OLED/Mini-LED, Dolby Atmos 7.1, dan DualSense Edge. Simulator Room dilengkapi kokpit balap Direct Drive Force Feedback dan PSVR2.",
  },
  {
    q: "Bagaimana jika saya tidak menyelesaikan pembayaran sebelum batas waktu?",
    a: "Booking yang melewati batas waktu pembayaran otomatis berstatus Expired dan jadwal ruangan tersebut langsung dibuka kembali agar dapat dipesan oleh pelanggan lain.",
  },
  {
    q: "Apakah semua ruangan sudah termasuk game PS5 populer?",
    a: "Ya! Setiap konsol sudah terinstal puluhan judul game terbaru seperti EA FC 25, Tekken 8, Gran Turismo 7, NBA 2K25, Call of Duty, Spider-Man 2, dan It Takes Two tanpa biaya tambahan.",
  },
];

export function FaqAccordion() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIdx === idx;
        return (
          <div
            key={item.q}
            className="glass-panel overflow-hidden rounded-2xl transition hover:border-neon-purple/30"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
            >
              <span className="text-sm font-semibold text-white sm:text-base">
                {item.q}
              </span>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-neon-violet transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-white/5 px-6 pb-5 pt-3 text-sm leading-relaxed text-slate-300">
                {item.a}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
