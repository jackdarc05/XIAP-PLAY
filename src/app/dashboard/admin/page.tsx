"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  LayoutDashboard,
  Users,
  DoorOpen,
  Gamepad2,
  CalendarCheck,
  CreditCard,
  Bell,
  FileBarChart,
  Settings,
  Loader2,
  Plus,
  Trash2,
  Download,
  FileSpreadsheet,
  Upload,
  CheckCircle2,
  XCircle,
  Play,
  Flag,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { StatusBadge } from "@/components/StatusBadge";
import { AdminMemberMonitor } from "@/components/AdminMemberMonitor";
import { formatIDR, formatDateID, formatTimeRange } from "@/lib/utils";
import {
  exportBookingsToExcel,
  exportBookingsToPDF,
  type ReportBookingRow,
} from "@/lib/exportReports";
import type {
  Booking,
  EnrichedProfile,
  Game,
  Notification,
  Payment,
  Room,
  RoomCategory,
} from "@/types/database";

type AdminMenu =
  | "dashboard"
  | "users"
  | "rooms"
  | "games"
  | "bookings"
  | "payments"
  | "notifications"
  | "reports"
  | "settings";

const MENU_ITEMS: Array<{ id: AdminMenu; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "Member & User", icon: Users },
  { id: "rooms", label: "Ruangan", icon: DoorOpen },
  { id: "games", label: "Game", icon: Gamepad2 },
  { id: "bookings", label: "Booking", icon: CalendarCheck },
  { id: "payments", label: "Pembayaran", icon: CreditCard },
  { id: "notifications", label: "Notifikasi", icon: Bell },
  { id: "reports", label: "Laporan", icon: FileBarChart },
  { id: "settings", label: "Pengaturan", icon: Settings },
];

export default function AdminDashboardPage() {
  const [menu, setMenu] = useState<AdminMenu>("dashboard");
  const [loading, setLoading] = useState(true);

  const [users, setUsers] = useState<EnrichedProfile[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  // Reports state
  const [reportPeriod, setReportPeriod] = useState<"daily" | "weekly" | "monthly">("monthly");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [reportData, setReportData] = useState<{
    rows: ReportBookingRow[];
    totalRevenue: number;
    totalBookings: number;
    popularRooms: Array<{ name: string; category: string; count: number; revenue: number }>;
    revenueSeries: Array<{ label: string; revenue: number; count: number }>;
  }>({
    rows: [],
    totalRevenue: 0,
    totalBookings: 0,
    popularRooms: [],
    revenueSeries: [],
  });

  // Room Form State
  const [showRoomForm, setShowRoomForm] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [roomCategory, setRoomCategory] = useState<RoomCategory>("Regular Room");
  const [roomPrice, setRoomPrice] = useState(60000);
  const [roomCapacity, setRoomCapacity] = useState(4);
  const [roomConsole, setRoomConsole] = useState("PlayStation 5 Pro");
  const [roomTv, setRoomTv] = useState('65" 4K OLED 120Hz');
  const [roomDesc, setRoomDesc] = useState("");
  const [roomImageUrl, setRoomImageUrl] = useState("/images/rooms/room-regular.svg");
  const [uploadingImg, setUploadingImg] = useState(false);

  // Game Form State
  const [gameTitle, setGameTitle] = useState("");
  const [gameGenre, setGameGenre] = useState("");
  const [gamePlatform, setGamePlatform] = useState<"PS5" | "PS4" | "PSVR2">("PS5");
  const [gameMaxPlayers, setGameMaxPlayers] = useState(2);

  // Settings State
  const [openHour, setOpenHour] = useState(10);
  const [closeHour, setCloseHour] = useState(24);
  const [paymentTimeout, setPaymentTimeout] = useState(15);
  const [loungeAddress, setLoungeAddress] = useState("Jl. Senopati Raya No. 88, Jakarta Selatan");
  const [loungePhone, setLoungePhone] = useState("+62 812-9000-7788");
  const [savingSettings, setSavingSettings] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes, gRes, bRes, pRes, nRes, sRes] = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        fetch("/api/rooms", { cache: "no-store" }),
        fetch("/api/games", { cache: "no-store" }),
        fetch("/api/bookings", { cache: "no-store" }),
        fetch("/api/payments", { cache: "no-store" }),
        fetch("/api/notifications", { cache: "no-store" }),
        fetch("/api/settings", { cache: "no-store" }),
      ]);

      if (uRes.ok) setUsers((await uRes.json()).data || []);
      if (rRes.ok) setRooms((await rRes.json()).data || []);
      if (gRes.ok) setGames((await gRes.json()).data || []);
      if (bRes.ok) setBookings((await bRes.json()).data || []);
      if (pRes.ok) setPayments((await pRes.json()).data || []);
      if (nRes.ok) setNotifications((await nRes.json()).data || []);
      if (sRes.ok) {
        const sJson = await sRes.json();
        if (sJson.data?.booking_rules) {
          setOpenHour(sJson.data.booking_rules.open_hour ?? 10);
          setCloseHour(sJson.data.booking_rules.close_hour ?? 24);
          setPaymentTimeout(sJson.data.booking_rules.payment_timeout_minutes ?? 15);
        }
        if (sJson.data?.lounge_info) {
          setLoungeAddress(sJson.data.lounge_info.address || "");
          setLoungePhone(sJson.data.lounge_info.phone || "");
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadReports = useCallback(async () => {
    const params = new URLSearchParams({ period: reportPeriod });
    if (startDate) params.set("startDate", startDate);
    if (endDate) params.set("endDate", endDate);

    const [repBookRes, repRevRes, repRoomRes] = await Promise.all([
      fetch(`/api/reports/bookings?${params.toString()}`, { cache: "no-store" }),
      fetch(`/api/reports/revenue?${params.toString()}`, { cache: "no-store" }),
      fetch(`/api/reports/rooms?${params.toString()}`, { cache: "no-store" }),
    ]);

    const repBook = repBookRes.ok ? await repBookRes.json() : { data: [] };
    const repRev = repRevRes.ok ? await repRevRes.json() : { data: { totalRevenue: 0, series: [] } };
    const repRoom = repRoomRes.ok ? await repRoomRes.json() : { data: [] };

    setReportData({
      rows: repBook.data || [],
      totalRevenue: repRev.data?.totalRevenue || 0,
      totalBookings: (repBook.data || []).length,
      popularRooms: repRoom.data || [],
      revenueSeries: repRev.data?.series || [],
    });
  }, [reportPeriod, startDate, endDate]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // Stats
  const customerCount = users.filter((u) => u.role === "customer").length;
  const totalRevenue = bookings
    .filter((b) =>
      ["Paid", "Waiting Approval", "Confirmed", "In Progress", "Completed"].includes(
        b.status
      )
    )
    .reduce((sum, b) => sum + b.total_price, 0);

  const handleRoomImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/rooms/upload", { method: "POST", body: formData });
      const json = await res.json();
      if (res.ok && json.url) {
        setRoomImageUrl(json.url);
      } else {
        alert(json.error || "Upload gambar gagal.");
      }
    } finally {
      setUploadingImg(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/rooms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: roomName,
        category: roomCategory,
        description: roomDesc,
        pricePerHour: Number(roomPrice),
        capacity: Number(roomCapacity),
        consoleType: roomConsole,
        tvSpec: roomTv,
        imageUrl: roomImageUrl,
        isFeatured: true,
        facilities: [
          { name: "DualSense Wireless Controller", icon: "gamepad" },
          { name: "Wi-Fi 6 Fiber 1 Gbps", icon: "wifi" },
        ],
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "Gagal menambah ruangan.");
      return;
    }
    setShowRoomForm(false);
    setRoomName("");
    setRoomDesc("");
    loadAll();
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!confirm("Hapus ruangan ini?")) return;
    const res = await fetch(`/api/rooms/${roomId}`, { method: "DELETE" });
    if (res.ok) loadAll();
    else alert((await res.json()).error || "Ruangan tidak bisa dihapus karena memiliki riwayat booking.");
  };

  const handleCreateGame = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/games", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: gameTitle,
        genre: gameGenre,
        platform: gamePlatform,
        maxPlayers: Number(gameMaxPlayers),
      }),
    });
    if (res.ok) {
      setGameTitle("");
      setGameGenre("");
      loadAll();
    } else {
      alert((await res.json()).error || "Gagal menambah game.");
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    const res = await fetch(`/api/games/${gameId}`, { method: "DELETE" });
    if (res.ok) loadAll();
  };

  const handleBookingAction = async (
    bookingId: string,
    status: "Confirmed" | "Rejected" | "In Progress" | "Completed"
  ) => {
    let rejectionReason = "";
    if (status === "Rejected") {
      rejectionReason = prompt("Alasan penolakan:") || "";
      if (!rejectionReason.trim()) return;
    }
    const res = await fetch(`/api/bookings/${bookingId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, rejectionReason }),
    });
    if (res.ok) loadAll();
    else alert((await res.json()).error || "Gagal update booking");
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          booking_rules: {
            open_hour: Number(openHour),
            close_hour: Number(closeHour),
            payment_timeout_minutes: Number(paymentTimeout),
            max_duration_hours: 8,
          },
          lounge_info: {
            brand_name: "PLAYZONE",
            tagline: "Next-Gen Private PlayStation Lounge",
            address: loungeAddress,
            phone: loungePhone,
            email: "concierge@playzone.id",
            maintenance_mode: false,
          },
        }),
      });
      if (res.ok) alert("Pengaturan berhasil disimpan!");
    } finally {
      setSavingSettings(false);
    }
  };

  const maxChartRev = Math.max(
    1,
    ...reportData.revenueSeries.map((s) => s.revenue)
  );

  return (
    <div className="min-h-screen bg-void text-slate-100">
      <Navbar />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:px-8">
        {/* Sidebar */}
        <aside className="glass-panel h-fit w-full shrink-0 rounded-2xl p-3 lg:sticky lg:top-24 lg:w-64">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-neon-violet">
            Admin Control Center
          </p>
          <nav className="mt-1 grid grid-cols-3 gap-1 lg:grid-cols-1">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = menu === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMenu(item.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition sm:text-sm ${
                    active
                      ? "bg-gradient-to-r from-neon-purple to-neon-blue text-white shadow-neon-purple"
                      : "text-slate-300 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 space-y-6">
          {loading ? (
            <div className="flex min-h-[360px] items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin text-neon-violet" />
            </div>
          ) : (
            <>
              {/* 1. DASHBOARD OVERVIEW */}
              {menu === "dashboard" && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div className="glass-panel rounded-2xl p-5">
                      <p className="text-xs text-slate-400">Total Pelanggan</p>
                      <p className="mt-2 font-display text-3xl font-extrabold text-white">
                        {customerCount}
                      </p>
                    </div>
                    <div className="glass-panel rounded-2xl p-5">
                      <p className="text-xs text-slate-400">Total Ruangan</p>
                      <p className="mt-2 font-display text-3xl font-extrabold text-neon-blue">
                        {rooms.length}
                      </p>
                    </div>
                    <div className="glass-panel rounded-2xl p-5">
                      <p className="text-xs text-slate-400">Total Booking</p>
                      <p className="mt-2 font-display text-3xl font-extrabold text-neon-cyan">
                        {bookings.length}
                      </p>
                    </div>
                    <div className="glass-panel rounded-2xl p-5">
                      <p className="text-xs text-slate-400">Total Pendapatan</p>
                      <p className="mt-2 font-display text-2xl font-extrabold text-gradient-neon">
                        {formatIDR(totalRevenue)}
                      </p>
                    </div>
                  </div>

                  {/* Charts: Revenue & Transactions */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="glass-panel rounded-2xl p-6">
                      <h2 className="font-display text-base font-bold text-white">
                        Grafik Pendapatan
                      </h2>
                      <p className="text-xs text-slate-400">
                        Ringkasan pendapatan berdasarkan tanggal transaksi
                      </p>
                      <div className="mt-6 flex h-52 items-end gap-3">
                        {reportData.revenueSeries.length === 0 ? (
                          <p className="m-auto text-xs text-slate-500">
                            Belum ada data pendapatan pada periode ini.
                          </p>
                        ) : (
                          reportData.revenueSeries.slice(-8).map((pt) => {
                            const pct = Math.max(8, Math.round((pt.revenue / maxChartRev) * 100));
                            return (
                              <div key={pt.label} className="flex flex-1 flex-col items-center gap-2">
                                <div className="group relative flex h-40 w-full items-end justify-center">
                                  <div
                                    style={{ height: `${pct}%` }}
                                    className="w-full max-w-[36px] rounded-t-lg bg-gradient-to-t from-neon-purple to-neon-cyan transition-all"
                                    title={`${pt.label}: ${formatIDR(pt.revenue)}`}
                                  />
                                </div>
                                <span className="text-[10px] text-slate-400">
                                  {pt.label.slice(5)}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="glass-panel rounded-2xl p-6">
                      <h2 className="font-display text-base font-bold text-white">
                        Grafik Transaksi
                      </h2>
                      <p className="text-xs text-slate-400">
                        Volume booking per tanggal
                      </p>
                      <div className="mt-6 space-y-3">
                        {reportData.revenueSeries.length === 0 ? (
                          <p className="py-16 text-center text-xs text-slate-500">
                            Belum ada transaksi tercatat.
                          </p>
                        ) : (
                          reportData.revenueSeries.slice(-6).map((pt) => (
                            <div key={pt.label} className="space-y-1">
                              <div className="flex justify-between text-xs">
                                <span className="text-slate-300">{pt.label}</span>
                                <span className="font-semibold text-neon-cyan">
                                  {pt.count} transaksi • {formatIDR(pt.revenue)}
                                </span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-obsidian">
                                <div
                                  style={{
                                    width: `${Math.min(100, Math.max(10, pt.count * 15))}%`,
                                  }}
                                  className="h-full rounded-full bg-gradient-to-r from-neon-blue to-neon-purple"
                                />
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Member Snapshot + Recent Activities */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="glass-panel rounded-2xl p-6">
                      <div className="mb-4 flex items-center justify-between">
                        <div>
                          <h2 className="font-display text-base font-bold text-white">
                            Pemantauan Member Terdaftar
                          </h2>
                          <p className="text-xs text-slate-400">
                            Member terbaru & total booking masing-masing
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setMenu("users")}
                          className="rounded-xl border border-neon-purple/40 bg-neon-purple/15 px-3 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-neon-purple/30"
                        >
                          Pantau Semua →
                        </button>
                      </div>
                      <div className="divide-y divide-white/10">
                        {users
                          .filter((u) => u.role === "customer")
                          .slice(0, 5)
                          .map((m) => (
                            <div
                              key={m.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                            >
                              <div>
                                <p className="font-semibold text-white">
                                  {m.full_name}{" "}
                                  <span
                                    className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                      m.is_active
                                        ? "bg-emerald-500/15 text-emerald-300"
                                        : "bg-rose-500/15 text-rose-300"
                                    }`}
                                  >
                                    {m.is_active ? "Aktif" : "Nonaktif"}
                                  </span>
                                </p>
                                <p className="text-xs text-slate-400">
                                  {m.email} • {m.member_stats?.totalBookings ?? 0} booking ({m.member_stats?.activeBookings ?? 0} aktif)
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-xs font-bold text-gradient-neon">
                                  {formatIDR(m.member_stats?.totalSpent ?? 0)}
                                </p>
                                <p className="text-[10px] text-slate-500">
                                  {m.member_stats?.totalHoursPlayed ?? 0} jam main
                                </p>
                              </div>
                            </div>
                          ))}
                        {users.filter((u) => u.role === "customer").length === 0 && (
                          <p className="py-8 text-center text-xs text-slate-500">
                            Belum ada member customer terdaftar.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="glass-panel rounded-2xl p-6">
                      <h2 className="mb-4 font-display text-base font-bold text-white">
                        Aktivitas Booking Terbaru
                      </h2>
                      <div className="divide-y divide-white/10">
                        {bookings.slice(0, 5).map((b) => (
                          <div
                            key={b.id}
                            className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                          >
                            <div>
                              <span className="font-mono text-xs text-neon-cyan">
                                {b.booking_code}
                              </span>{" "}
                              <span className="font-semibold text-white">
                                {b.profiles?.full_name || "Customer"}
                              </span>{" "}
                              <span className="text-slate-400">memesan {b.rooms?.name}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs font-bold text-white">
                                {formatIDR(b.total_price)}
                              </span>
                              <StatusBadge status={b.status} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 2. MEMBER & PENGGUNA */}
              {menu === "users" && (
                <AdminMemberMonitor
                  members={users}
                  onRefresh={loadAll}
                  onBookingAction={handleBookingAction}
                />
              )}

              {/* 3. RUANGAN */}
              {menu === "rooms" && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-white">
                      Manajemen Ruangan ({rooms.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowRoomForm((s) => !s)}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-4 py-2.5 text-xs font-bold text-white"
                    >
                      <Plus className="h-4 w-4" />
                      Tambah Ruangan
                    </button>
                  </div>

                  {showRoomForm && (
                    <form
                      onSubmit={handleCreateRoom}
                      className="glass-panel grid gap-4 rounded-2xl p-6 sm:grid-cols-2"
                    >
                      <input
                        required
                        placeholder="Nama Ruangan"
                        value={roomName}
                        onChange={(e) => setRoomName(e.target.value)}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                      />
                      <select
                        value={roomCategory}
                        onChange={(e) => setRoomCategory(e.target.value as RoomCategory)}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                      >
                        <option value="Regular Room">Regular Room</option>
                        <option value="VIP Room">VIP Room</option>
                        <option value="Simulator Room">Simulator Room</option>
                      </select>
                      <input
                        type="number"
                        required
                        placeholder="Harga per Jam (IDR)"
                        value={roomPrice}
                        onChange={(e) => setRoomPrice(Number(e.target.value))}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                      />
                      <input
                        type="number"
                        required
                        placeholder="Kapasitas Pemain"
                        value={roomCapacity}
                        onChange={(e) => setRoomCapacity(Number(e.target.value))}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                      />
                      <input
                        required
                        placeholder="Konsol (mis. PlayStation 5 Pro)"
                        value={roomConsole}
                        onChange={(e) => setRoomConsole(e.target.value)}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                      />
                      <input
                        required
                        placeholder='Spesifikasi Layar (mis. 65" 4K OLED 120Hz)'
                        value={roomTv}
                        onChange={(e) => setRoomTv(e.target.value)}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white"
                      />
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 flex items-center gap-2 text-xs text-slate-300">
                          <Upload className="h-3.5 w-3.5 text-neon-cyan" />
                          Upload Foto Ruangan (Supabase Storage) atau masukkan URL
                        </label>
                        <div className="flex flex-wrap gap-3">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleRoomImageUpload}
                            className="text-xs text-slate-300"
                          />
                          {uploadingImg && (
                            <span className="text-xs text-neon-cyan">Mengunggah...</span>
                          )}
                        </div>
                        <input
                          required
                          value={roomImageUrl}
                          onChange={(e) => setRoomImageUrl(e.target.value)}
                          className="mt-2 w-full rounded-xl border border-white/15 bg-obsidian px-3.5 py-2 text-xs text-white"
                        />
                      </div>
                      <textarea
                        required
                        minLength={10}
                        rows={3}
                        placeholder="Deskripsi lengkap ruangan..."
                        value={roomDesc}
                        onChange={(e) => setRoomDesc(e.target.value)}
                        className="rounded-xl border border-white/15 bg-obsidian px-3.5 py-2.5 text-sm text-white sm:col-span-2"
                      />
                      <div className="flex justify-end gap-2 sm:col-span-2">
                        <button
                          type="button"
                          onClick={() => setShowRoomForm(false)}
                          className="rounded-xl border border-white/15 px-4 py-2 text-xs text-slate-300"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          className="rounded-xl bg-neon-purple px-5 py-2 text-xs font-bold text-white"
                        >
                          Simpan Ruangan
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid gap-4 md:grid-cols-2">
                    {rooms.map((r) => (
                      <div
                        key={r.id}
                        className="glass-panel flex items-center justify-between gap-4 rounded-2xl p-4"
                      >
                        <div>
                          <span className="text-[11px] font-semibold text-neon-cyan">
                            {r.category}
                          </span>
                          <h3 className="font-display text-base font-bold text-white">
                            {r.name}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {formatIDR(r.price_per_hour)}/jam • Maks {r.capacity} orang
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteRoom(r.id)}
                          className="rounded-xl border border-rose-500/30 p-2 text-rose-400 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4. GAME */}
              {menu === "games" && (
                <div className="space-y-5">
                  <form
                    onSubmit={handleCreateGame}
                    className="glass-panel grid gap-3 rounded-2xl p-5 sm:grid-cols-5"
                  >
                    <input
                      required
                      placeholder="Judul Game"
                      value={gameTitle}
                      onChange={(e) => setGameTitle(e.target.value)}
                      className="rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white sm:col-span-2"
                    />
                    <input
                      required
                      placeholder="Genre"
                      value={gameGenre}
                      onChange={(e) => setGameGenre(e.target.value)}
                      className="rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                    />
                    <select
                      value={gamePlatform}
                      onChange={(e) =>
                        setGamePlatform(e.target.value as "PS5" | "PS4" | "PSVR2")
                      }
                      className="rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                    >
                      <option value="PS5">PS5</option>
                      <option value="PS4">PS4</option>
                      <option value="PSVR2">PSVR2</option>
                    </select>
                    <button
                      type="submit"
                      className="rounded-xl bg-neon-purple px-4 py-2 text-xs font-bold text-white"
                    >
                      + Tambah Game
                    </button>
                  </form>

                  <div className="glass-panel divide-y divide-white/10 rounded-2xl">
                    {games.map((g) => (
                      <div
                        key={g.id}
                        className="flex items-center justify-between px-5 py-3.5"
                      >
                        <div>
                          <p className="font-semibold text-white">{g.title}</p>
                          <p className="text-xs text-slate-400">
                            {g.genre} • {g.platform} • Maks {g.max_players} pemain
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGame(g.id)}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. BOOKING */}
              {menu === "bookings" && (
                <div className="space-y-3">
                  <h2 className="font-display text-xl font-bold text-white">
                    Semua Data Booking ({bookings.length})
                  </h2>
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 md:flex-row md:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-bold text-neon-cyan">
                            {b.booking_code}
                          </span>
                          <StatusBadge status={b.status} />
                        </div>
                        <p className="mt-1 font-bold text-white">
                          {b.rooms?.name} — {b.profiles?.full_name}
                        </p>
                        <p className="text-xs text-slate-400">
                          {formatDateID(b.booking_date)} •{" "}
                          {formatTimeRange(b.start_hour, b.duration_hours)} •{" "}
                          {formatIDR(b.total_price)}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {(b.status === "Waiting Approval" || b.status === "Paid") && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleBookingAction(b.id, "Confirmed")}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Setujui
                            </button>
                            <button
                              type="button"
                              onClick={() => handleBookingAction(b.id, "Rejected")}
                              className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Tolak
                            </button>
                          </>
                        )}
                        {b.status === "Confirmed" && (
                          <button
                            type="button"
                            onClick={() => handleBookingAction(b.id, "In Progress")}
                            className="inline-flex items-center gap-1 rounded-xl bg-neon-purple px-3 py-1.5 text-xs font-bold text-white"
                          >
                            <Play className="h-3.5 w-3.5" /> Mulai
                          </button>
                        )}
                        {b.status === "In Progress" && (
                          <button
                            type="button"
                            onClick={() => handleBookingAction(b.id, "Completed")}
                            className="inline-flex items-center gap-1 rounded-xl bg-cyan-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            <Flag className="h-3.5 w-3.5" /> Selesai
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* 6. PEMBAYARAN */}
              {menu === "payments" && (
                <div className="glass-panel overflow-x-auto rounded-2xl p-6">
                  <h2 className="mb-4 font-display text-xl font-bold text-white">
                    Riwayat Pembayaran Midtrans ({payments.length})
                  </h2>
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-b border-white/10 text-xs uppercase text-slate-400">
                      <tr>
                        <th className="py-3">Order ID</th>
                        <th className="py-3">Pelanggan</th>
                        <th className="py-3">Nominal</th>
                        <th className="py-3">Metode</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-3 font-mono text-xs text-neon-cyan">
                            {p.order_id}
                          </td>
                          <td className="py-3 text-white">
                            {p.profiles?.full_name || "-"}
                          </td>
                          <td className="py-3 font-semibold text-white">
                            {formatIDR(p.amount)}
                          </td>
                          <td className="py-3 uppercase text-slate-300">
                            {p.payment_type || "snap"}
                          </td>
                          <td className="py-3 uppercase text-emerald-300">
                            {p.transaction_status}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* 7. NOTIFIKASI */}
              {menu === "notifications" && (
                <div className="glass-panel divide-y divide-white/10 rounded-2xl p-2">
                  {notifications.length === 0 ? (
                    <p className="p-8 text-center text-sm text-slate-400">
                      Belum ada notifikasi.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="p-4">
                        <p className="text-sm font-bold text-white">{n.title}</p>
                        <p className="mt-1 text-xs text-slate-300">{n.message}</p>
                        <p className="mt-1 text-[10px] text-slate-500">
                          {new Date(n.created_at).toLocaleString("id-ID")}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* 8. LAPORAN */}
              {menu === "reports" && (
                <div className="space-y-6">
                  <div className="glass-panel flex flex-wrap items-end justify-between gap-4 rounded-2xl p-5">
                    <div className="flex flex-wrap gap-3">
                      <div>
                        <label className="mb-1 block text-xs text-slate-400">
                          Periode
                        </label>
                        <select
                          value={reportPeriod}
                          onChange={(e) =>
                            setReportPeriod(
                              e.target.value as "daily" | "weekly" | "monthly"
                            )
                          }
                          className="rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-xs text-white"
                        >
                          <option value="daily">Harian</option>
                          <option value="weekly">Mingguan</option>
                          <option value="monthly">Bulanan</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-400">
                          Dari Tanggal
                        </label>
                        <input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-xs text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-slate-400">
                          Sampai Tanggal
                        </label>
                        <input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-xs text-white"
                        />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          exportBookingsToPDF(reportData.rows, {
                            totalRevenue: reportData.totalRevenue,
                            totalBookings: reportData.totalBookings,
                            periodLabel: `${reportPeriod.toUpperCase()} ${startDate || ""} ${endDate || ""}`.trim(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
                      >
                        <Download className="h-4 w-4" />
                        Ekspor PDF
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          exportBookingsToExcel(reportData.rows, {
                            totalRevenue: reportData.totalRevenue,
                            totalBookings: reportData.totalBookings,
                            periodLabel: `${reportPeriod.toUpperCase()} ${startDate || ""} ${endDate || ""}`.trim(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                      >
                        <FileSpreadsheet className="h-4 w-4" />
                        Ekspor Excel
                      </button>
                    </div>
                  </div>

                  {/* Popular Rooms */}
                  <div className="glass-panel rounded-2xl p-6">
                    <h3 className="mb-4 font-display text-base font-bold text-white">
                      Ruangan Terpopuler
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {reportData.popularRooms.map((pr) => (
                        <div
                          key={pr.name}
                          className="rounded-xl border border-white/10 bg-obsidian p-4"
                        >
                          <p className="text-xs text-neon-violet">{pr.category}</p>
                          <p className="font-bold text-white">{pr.name}</p>
                          <p className="mt-1 text-xs text-slate-300">
                            {pr.count} booking • {formatIDR(pr.revenue)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Report Table */}
                  <div className="glass-panel overflow-x-auto rounded-2xl p-6">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="border-b border-white/10 uppercase text-slate-400">
                        <tr>
                          <th className="py-3">Kode</th>
                          <th className="py-3">Tanggal</th>
                          <th className="py-3">Pelanggan</th>
                          <th className="py-3">Ruangan</th>
                          <th className="py-3">Durasi</th>
                          <th className="py-3">Total</th>
                          <th className="py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {reportData.rows.map((r) => (
                          <tr key={r.booking_code}>
                            <td className="py-3 font-mono text-neon-cyan">
                              {r.booking_code}
                            </td>
                            <td className="py-3 text-slate-300">{r.booking_date}</td>
                            <td className="py-3 text-white">{r.customer_name}</td>
                            <td className="py-3 text-slate-200">{r.room_name}</td>
                            <td className="py-3 text-slate-300">{r.duration_hours} jam</td>
                            <td className="py-3 font-semibold text-white">
                              {formatIDR(r.total_price)}
                            </td>
                            <td className="py-3 text-slate-200">{r.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 9. PENGATURAN */}
              {menu === "settings" && (
                <form
                  onSubmit={handleSaveSettings}
                  className="glass-panel max-w-xl space-y-4 rounded-2xl p-6"
                >
                  <h2 className="font-display text-xl font-bold text-white">
                    Pengaturan Lounge & Booking
                  </h2>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">
                        Jam Buka (WIB)
                      </label>
                      <input
                        type="number"
                        value={openHour}
                        onChange={(e) => setOpenHour(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-slate-300">
                        Jam Tutup (WIB)
                      </label>
                      <input
                        type="number"
                        value={closeHour}
                        onChange={(e) => setCloseHour(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Batas Waktu Pembayaran (Menit)
                    </label>
                    <input
                      type="number"
                      value={paymentTimeout}
                      onChange={(e) => setPaymentTimeout(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Alamat Lounge
                    </label>
                    <input
                      type="text"
                      value={loungeAddress}
                      onChange={(e) => setLoungeAddress(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs text-slate-300">
                      Telepon / WhatsApp
                    </label>
                    <input
                      type="text"
                      value={loungePhone}
                      onChange={(e) => setLoungePhone(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-obsidian px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-6 py-2.5 text-sm font-bold text-white"
                  >
                    {savingSettings ? "Menyimpan..." : "Simpan Pengaturan"}
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
