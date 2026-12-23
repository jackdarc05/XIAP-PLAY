import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { formatIDR } from "@/lib/utils";
import type { EnrichedProfile } from "@/types/database";

export interface ReportBookingRow {
  booking_code: string;
  booking_date: string;
  room_name: string;
  room_category: string;
  customer_name: string;
  duration_hours: number;
  total_price: number;
  status: string;
}

export function exportBookingsToPDF(
  rows: ReportBookingRow[],
  summary: { totalRevenue: number; totalBookings: number; periodLabel: string }
) {
  const doc = new jsPDF({ orientation: "landscape" });

  doc.setFontSize(18);
  doc.text("PLAYZONE Gaming Lounge - Laporan Booking & Pendapatan", 14, 18);
  doc.setFontSize(10);
  doc.text(`Periode: ${summary.periodLabel}`, 14, 26);
  doc.text(
    `Total Booking: ${summary.totalBookings}   |   Total Pendapatan: ${formatIDR(summary.totalRevenue)}`,
    14,
    32
  );

  autoTable(doc, {
    startY: 38,
    head: [
      [
        "Kode Booking",
        "Tanggal",
        "Pelanggan",
        "Ruangan",
        "Kategori",
        "Durasi",
        "Total",
        "Status",
      ],
    ],
    body: rows.map((r) => [
      r.booking_code,
      r.booking_date,
      r.customer_name,
      r.room_name,
      r.room_category,
      `${r.duration_hours} jam`,
      formatIDR(r.total_price),
      r.status,
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [147, 51, 234] },
  });

  doc.save(`PLAYZONE-Laporan-${Date.now()}.pdf`);
}

export function exportBookingsToExcel(
  rows: ReportBookingRow[],
  summary: { totalRevenue: number; totalBookings: number; periodLabel: string }
) {
  const sheetData = rows.map((r) => ({
    "Kode Booking": r.booking_code,
    Tanggal: r.booking_date,
    Pelanggan: r.customer_name,
    Ruangan: r.room_name,
    Kategori: r.room_category,
    "Durasi (Jam)": r.duration_hours,
    "Total Harga (IDR)": r.total_price,
    Status: r.status,
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const summarySheet = XLSX.utils.json_to_sheet([
    {
      Periode: summary.periodLabel,
      "Total Booking": summary.totalBookings,
      "Total Pendapatan (IDR)": summary.totalRevenue,
    },
  ]);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data Booking");
  XLSX.utils.book_append_sheet(workbook, summarySheet, "Ringkasan");

  XLSX.writeFile(workbook, `PLAYZONE-Laporan-${Date.now()}.xlsx`);
}

export function exportMembersToExcel(members: EnrichedProfile[]) {
  const sheetData = members.map((m) => ({
    "Nama Lengkap": m.full_name,
    Email: m.email,
    "No. HP / WhatsApp": m.phone || "-",
    Role: m.role,
    "Status Akun": m.is_active ? "Aktif" : "Nonaktif",
    "Total Booking": m.member_stats?.totalBookings ?? 0,
    "Booking Aktif": m.member_stats?.activeBookings ?? 0,
    "Sesi Selesai": m.member_stats?.completedBookings ?? 0,
    "Total Jam Main": m.member_stats?.totalHoursPlayed ?? 0,
    "Total Pengeluaran (IDR)": m.member_stats?.totalSpent ?? 0,
    "Ruangan Favorit": m.member_stats?.favoriteRoom || "-",
    "Terdaftar Sejak": new Date(m.created_at).toLocaleDateString("id-ID"),
  }));

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Data Member PLAYZONE");
  XLSX.writeFile(workbook, `PLAYZONE-Members-${Date.now()}.xlsx`);
}
