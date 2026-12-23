"use client";

import React, { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  Eye,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  CalendarCheck,
  Clock,
  CreditCard,
  Star,
  Bell,
  Phone,
  Mail,
  Trophy,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  Play,
  Flag,
  FileSpreadsheet,
  Sparkles,
  UserCheck,
  UserX,
  ExternalLink,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { formatIDR, formatDateID, formatTimeRange } from "@/lib/utils";
import { exportMembersToExcel } from "@/lib/exportReports";
import type {
  EnrichedProfile,
  MemberDetailPayload,
} from "@/types/database";

interface AdminMemberMonitorProps {
  members: EnrichedProfile[];
  onRefresh: () => Promise<void>;
  onBookingAction: (
    bookingId: string,
    status: "Confirmed" | "Rejected" | "In Progress" | "Completed"
  ) => Promise<void>;
}

const ACTIVE_BOOKING_SET = new Set([
  "Pending Payment",
  "Paid",
  "Waiting Approval",
  "Confirmed",
  "In Progress",
]);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "PZ";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function AdminMemberMonitor({
  members,
  onRefresh,
  onBookingAction,
}: AdminMemberMonitorProps) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "customer" | "operator" | "admin">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [activityFilter, setActivityFilter] = useState<
    "all" | "has_active" | "has_history" | "no_booking"
  >("all");
  const [sortBy, setSortBy] = useState<"newest" | "spent_desc" | "bookings_desc" | "name_asc">(
    "newest"
  );

  // Member detail drawer/modal state
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<MemberDetailPayload | null>(null);
  const [detailTab, setDetailTab] = useState<"bookings" | "payments" | "reviews" | "notifications">(
    "bookings"
  );
  const [bookingFilter, setBookingFilter] = useState<"all" | "active" | "completed" | "cancelled">(
    "all"
  );
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const openMemberDetail = useCallback(async (userId: string) => {
    setSelectedMemberId(userId);
    setDetailLoading(true);
    setDetailTab("bookings");
    setBookingFilter("all");
    try {
      const res = await fetch(`/api/users/${userId}?detail=true`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setDetailData(json.data);
      } else {
        setDetailData(null);
      }
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const handleToggleActive = async (member: EnrichedProfile) => {
    const nextState = !member.is_active;
    const label = nextState ? "mengaktifkan kembali" : "menonaktifkan (suspend)";
    if (!confirm(`Yakin ingin ${label} akun ${member.full_name}?`)) return;

    setBusyUserId(member.id);
    try {
      const res = await fetch(`/api/users/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextState }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal mengubah status akun.");
        return;
      }
      await onRefresh();
      if (selectedMemberId === member.id) {
        await openMemberDetail(member.id);
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRoleChange = async (userId: string, role: string) => {
    setBusyUserId(userId);
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal mengubah role pengguna.");
        return;
      }
      await onRefresh();
      if (selectedMemberId === userId) {
        await openMemberDetail(userId);
      }
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDeleteUser = async (member: EnrichedProfile) => {
    if (
      !confirm(
        `Hapus akun ${member.full_name} (${member.email}) secara permanen? Seluruh data terkait akan ikut terhapus.`
      )
    ) {
      return;
    }

    setBusyUserId(member.id);
    try {
      const res = await fetch(`/api/users/${member.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Gagal menghapus akun.");
        return;
      }
      if (selectedMemberId === member.id) {
        setSelectedMemberId(null);
        setDetailData(null);
      }
      await onRefresh();
    } finally {
      setBusyUserId(null);
    }
  };

  // Summary KPIs across all registered members
  const kpis = useMemo(() => {
    const customers = members.filter((m) => m.role === "customer");
    const activeAccounts = members.filter((m) => m.is_active).length;
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const newThisWeek = customers.filter(
      (m) => new Date(m.created_at).getTime() >= sevenDaysAgo
    ).length;

    const membersWithActiveBooking = members.filter(
      (m) => (m.member_stats?.activeBookings ?? 0) > 0
    ).length;

    const totalMemberBookings = members.reduce(
      (sum, m) => sum + (m.member_stats?.totalBookings ?? 0),
      0
    );
    const totalHoursPlayed = members.reduce(
      (sum, m) => sum + (m.member_stats?.totalHoursPlayed ?? 0),
      0
    );
    const totalMemberRevenue = members.reduce(
      (sum, m) => sum + (m.member_stats?.totalSpent ?? 0),
      0
    );

    const topSpender = [...customers].sort(
      (a, b) => (b.member_stats?.totalSpent ?? 0) - (a.member_stats?.totalSpent ?? 0)
    )[0];

    return {
      totalMembers: members.length,
      totalCustomers: customers.length,
      activeAccounts,
      inactiveAccounts: members.length - activeAccounts,
      newThisWeek,
      membersWithActiveBooking,
      totalMemberBookings,
      totalHoursPlayed,
      totalMemberRevenue,
      topSpender,
    };
  }, [members]);

  // Filtered & sorted members list
  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();

    return members
      .filter((m) => {
        if (roleFilter !== "all" && m.role !== roleFilter) return false;
        if (statusFilter === "active" && !m.is_active) return false;
        if (statusFilter === "inactive" && m.is_active) return false;

        const stats = m.member_stats;
        if (activityFilter === "has_active" && (stats?.activeBookings ?? 0) === 0)
          return false;
        if (activityFilter === "has_history" && (stats?.totalBookings ?? 0) === 0)
          return false;
        if (activityFilter === "no_booking" && (stats?.totalBookings ?? 0) > 0)
          return false;

        if (q) {
          const matchesText =
            m.full_name.toLowerCase().includes(q) ||
            m.email.toLowerCase().includes(q) ||
            (m.phone || "").toLowerCase().includes(q) ||
            (stats?.favoriteRoom || "").toLowerCase().includes(q);
          if (!matchesText) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "spent_desc") {
          return (b.member_stats?.totalSpent ?? 0) - (a.member_stats?.totalSpent ?? 0);
        }
        if (sortBy === "bookings_desc") {
          return (
            (b.member_stats?.totalBookings ?? 0) -
            (a.member_stats?.totalBookings ?? 0)
          );
        }
        if (sortBy === "name_asc") {
          return a.full_name.localeCompare(b.full_name);
        }
        return (
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
      });
  }, [members, search, roleFilter, statusFilter, activityFilter, sortBy]);

  const filteredDetailBookings = useMemo(() => {
    if (!detailData) return [];
    return detailData.bookings.filter((b) => {
      if (bookingFilter === "active") return ACTIVE_BOOKING_SET.has(b.status);
      if (bookingFilter === "completed") return b.status === "Completed";
      if (bookingFilter === "cancelled") {
        return ["Rejected", "Cancelled", "Expired"].includes(b.status);
      }
      return true;
    });
  }, [detailData, bookingFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-neon-cyan">
            <Sparkles className="h-3.5 w-3.5" />
            Member Monitoring Center
          </span>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-white">
            Pemantauan Member & Aktivitas Booking
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Pantau seluruh member terdaftar, histori pemesanan, pembayaran Midtrans, serta kendali status akun secara real-time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => exportMembersToExcel(filteredMembers)}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Ekspor Data Member (Excel)
        </button>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Total Member Terdaftar</span>
            <Users className="h-4 w-4 text-neon-violet" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-white">
            {kpis.totalCustomers}
            <span className="ml-2 text-xs font-medium text-slate-400">
              ({kpis.totalMembers} total akun)
            </span>
          </p>
          <p className="mt-1.5 text-[11px] text-emerald-400">
            +{kpis.newThisWeek} member baru 7 hari terakhir • {kpis.activeAccounts} aktif
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Member Booking Aktif</span>
            <CalendarCheck className="h-4 w-4 text-neon-cyan" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-neon-cyan">
            {kpis.membersWithActiveBooking}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Member dengan jadwal aktif / menunggu konfirmasi
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Akumulasi Sesi & Jam Main</span>
            <Clock className="h-4 w-4 text-neon-blue" />
          </div>
          <p className="mt-2 font-display text-3xl font-extrabold text-white">
            {kpis.totalMemberBookings}
            <span className="ml-2 text-sm font-semibold text-neon-blue">
              ({kpis.totalHoursPlayed} jam)
            </span>
          </p>
          <p className="mt-1.5 text-[11px] text-slate-400">
            Total seluruh booking oleh member
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Top Spender Member</span>
            <Trophy className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 truncate font-display text-lg font-extrabold text-gradient-neon">
            {kpis.topSpender && (kpis.topSpender.member_stats?.totalSpent ?? 0) > 0
              ? kpis.topSpender.full_name
              : "Belum ada transaksi"}
          </p>
          <p className="mt-1.5 text-[11px] text-slate-300">
            {kpis.topSpender && (kpis.topSpender.member_stats?.totalSpent ?? 0) > 0
              ? `Total belanja: ${formatIDR(kpis.topSpender.member_stats?.totalSpent ?? 0)}`
              : `Total nilai transaksi: ${formatIDR(kpis.totalMemberRevenue)}`}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, no. HP, atau ruangan..."
              className="w-full rounded-xl border border-white/15 bg-obsidian py-2.5 pl-10 pr-3.5 text-xs text-white placeholder:text-slate-500 focus:border-neon-purple focus:outline-none"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(e.target.value as "all" | "customer" | "operator" | "admin")
            }
            className="rounded-xl border border-white/15 bg-obsidian px-3 py-2.5 text-xs text-white md:col-span-2"
          >
            <option value="all">Semua Role</option>
            <option value="customer">Customer (Member)</option>
            <option value="operator">Operator</option>
            <option value="admin">Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "inactive")
            }
            className="rounded-xl border border-white/15 bg-obsidian px-3 py-2.5 text-xs text-white md:col-span-2"
          >
            <option value="all">Semua Status Akun</option>
            <option value="active">Akun Aktif</option>
            <option value="inactive">Nonaktif / Suspend</option>
          </select>

          <select
            value={activityFilter}
            onChange={(e) =>
              setActivityFilter(
                e.target.value as "all" | "has_active" | "has_history" | "no_booking"
              )
            }
            className="rounded-xl border border-white/15 bg-obsidian px-3 py-2.5 text-xs text-white md:col-span-2"
          >
            <option value="all">Semua Aktivitas</option>
            <option value="has_active">Ada Booking Aktif</option>
            <option value="has_history">Pernah Booking</option>
            <option value="no_booking">Belum Pernah Booking</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(
                e.target.value as "newest" | "spent_desc" | "bookings_desc" | "name_asc"
              )
            }
            className="rounded-xl border border-white/15 bg-obsidian px-3 py-2.5 text-xs text-white md:col-span-2"
          >
            <option value="newest">Terbaru Daftar</option>
            <option value="spent_desc">Belanja Tertinggi</option>
            <option value="bookings_desc">Booking Terbanyak</option>
            <option value="name_asc">Nama A - Z</option>
          </select>
        </div>
      </div>

      {/* Members Table */}
      <div className="glass-panel overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <p className="text-sm font-bold text-white">
            Menampilkan {filteredMembers.length} dari {members.length} akun terdaftar
          </p>
          <span className="text-xs text-slate-400">
            Klik &ldquo;Pantau Detail&rdquo; untuk melihat seluruh histori booking & pembayaran member
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-white/10 bg-obsidian/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3.5">Member</th>
                <th className="px-4 py-3.5">Kontak & Bergabung</th>
                <th className="px-4 py-3.5">Status Akun & Role</th>
                <th className="px-4 py-3.5">Aktivitas Booking</th>
                <th className="px-4 py-3.5">Total Pengeluaran</th>
                <th className="px-5 py-3.5 text-right">Aksi Pemantauan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-sm text-slate-400">
                    Tidak ada member yang sesuai dengan kriteria pencarian atau filter.
                  </td>
                </tr>
              ) : (
                filteredMembers.map((m) => {
                  const stats = m.member_stats;
                  const busy = busyUserId === m.id;
                  return (
                    <tr
                      key={m.id}
                      className="transition hover:bg-white/[0.03]"
                    >
                      {/* Member identity */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue font-display text-xs font-extrabold text-white shadow-neon-purple">
                            {getInitials(m.full_name)}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {m.full_name}
                            </p>
                            <p className="truncate text-xs text-slate-400">
                              {stats?.favoriteRoom
                                ? `Favorit: ${stats.favoriteRoom}`
                                : "Belum ada ruangan favorit"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Contact & Join date */}
                      <td className="px-4 py-4 text-xs">
                        <p className="flex items-center gap-1.5 text-slate-200">
                          <Mail className="h-3.5 w-3.5 text-neon-blue" />
                          <span>{m.email}</span>
                        </p>
                        <p className="mt-1 flex items-center gap-1.5 text-slate-400">
                          <Phone className="h-3.5 w-3.5 text-neon-cyan" />
                          <span>{m.phone || "-"}</span>
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">
                          Daftar: {new Date(m.created_at).toLocaleDateString("id-ID")}
                        </p>
                      </td>

                      {/* Status & Role */}
                      <td className="px-4 py-4">
                        <div className="flex flex-col items-start gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              m.is_active
                                ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                                : "border-rose-500/35 bg-rose-500/15 text-rose-300"
                            }`}
                          >
                            {m.is_active ? (
                              <>
                                <UserCheck className="h-3 w-3" /> Aktif
                              </>
                            ) : (
                              <>
                                <UserX className="h-3 w-3" /> Nonaktif
                              </>
                            )}
                          </span>

                          <select
                            disabled={busy}
                            value={m.role}
                            onChange={(e) => handleRoleChange(m.id, e.target.value)}
                            className="rounded-lg border border-white/15 bg-obsidian px-2.5 py-1 text-xs font-medium text-slate-200 focus:border-neon-purple focus:outline-none"
                          >
                            <option value="customer">customer</option>
                            <option value="operator">operator</option>
                            <option value="admin">admin</option>
                          </select>
                        </div>
                      </td>

                      {/* Booking summary */}
                      <td className="px-4 py-4 text-xs">
                        <div className="space-y-1.5">
                          <p className="font-semibold text-white">
                            {stats?.totalBookings ?? 0} booking •{" "}
                            <span className="text-neon-cyan">
                              {stats?.totalHoursPlayed ?? 0} jam
                            </span>
                          </p>

                          {(stats?.activeBookings ?? 0) > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-neon-purple/40 bg-neon-purple/20 px-2.5 py-0.5 text-[11px] font-semibold text-purple-200">
                              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-neon-cyan" />
                              {stats?.activeBookings} Booking Aktif
                            </span>
                          ) : (
                            <span className="text-[11px] text-slate-500">
                              Tidak ada booking aktif
                            </span>
                          )}

                          {stats?.lastBookingDate && (
                            <p className="text-[11px] text-slate-400">
                              Terakhir: {formatDateID(stats.lastBookingDate)} (
                              {stats.lastBookingStatus})
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Spending */}
                      <td className="px-4 py-4">
                        <p className="font-display text-sm font-extrabold text-gradient-neon">
                          {formatIDR(stats?.totalSpent ?? 0)}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {stats?.completedBookings ?? 0} selesai •{" "}
                          {stats?.cancelledOrExpiredBookings ?? 0} batal/expired
                        </p>
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openMemberDetail(m.id)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-neon-purple to-neon-blue px-3 py-2 text-xs font-bold text-white shadow-neon-purple transition hover:opacity-90"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            Pantau Detail
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleActive(m)}
                            title={m.is_active ? "Suspend Akun" : "Aktifkan Akun"}
                            className={`rounded-xl border p-2 transition ${
                              m.is_active
                                ? "border-amber-500/30 text-amber-300 hover:bg-amber-500/15"
                                : "border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/15"
                            }`}
                          >
                            {m.is_active ? (
                              <ShieldAlert className="h-4 w-4" />
                            ) : (
                              <ShieldCheck className="h-4 w-4" />
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDeleteUser(m)}
                            title="Hapus Pengguna"
                            className="rounded-xl border border-rose-500/30 p-2 text-rose-400 transition hover:bg-rose-500/15"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* FULL MEMBER MONITORING MODAL / DRAWER */}
      {selectedMemberId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6">
          <div className="glass-panel neon-border-purple flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 bg-obsidian/90 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-neon-purple to-neon-blue font-display text-sm font-extrabold text-white">
                  {detailData ? getInitials(detailData.profile.full_name) : "PZ"}
                </div>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-white">
                    {detailData ? detailData.profile.full_name : "Memuat Data Member..."}
                  </h3>
                  {detailData && (
                    <p className="text-xs text-slate-400">
                      {detailData.profile.email} • {detailData.profile.phone || "No. HP belum diisi"} • Role:{" "}
                      <span className="font-semibold uppercase text-neon-cyan">
                        {detailData.profile.role}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedMemberId(null);
                  setDetailData(null);
                }}
                className="rounded-xl border border-white/10 bg-surface p-2 text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {detailLoading || !detailData ? (
                <div className="flex min-h-[280px] items-center justify-center">
                  <Loader2 className="h-8 w-8 animate-spin text-neon-violet" />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Member 4 Stats */}
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-white/10 bg-obsidian p-4">
                      <p className="text-[11px] text-slate-400">Total Booking</p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-white">
                        {detailData.stats.totalBookings}
                      </p>
                      <p className="text-[11px] text-neon-cyan">
                        {detailData.stats.activeBookings} aktif • {detailData.stats.completedBookings} selesai
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-obsidian p-4">
                      <p className="text-[11px] text-slate-400">Total Jam Main</p>
                      <p className="mt-1 font-display text-2xl font-extrabold text-neon-blue">
                        {detailData.stats.totalHoursPlayed} Jam
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Favorit: {detailData.stats.favoriteRoom || "-"}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-obsidian p-4">
                      <p className="text-[11px] text-slate-400">Total Pengeluaran</p>
                      <p className="mt-1 font-display text-xl font-extrabold text-gradient-neon">
                        {formatIDR(detailData.stats.totalSpent)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {detailData.payments.length} transaksi tercatat
                      </p>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-obsidian p-4">
                      <p className="text-[11px] text-slate-400">Status & Kendali Akun</p>
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(detailData.profile)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                            detailData.profile.is_active
                              ? "bg-emerald-500/20 text-emerald-300 hover:bg-rose-500/20 hover:text-rose-300"
                              : "bg-rose-500/20 text-rose-300 hover:bg-emerald-500/20 hover:text-emerald-300"
                          }`}
                        >
                          {detailData.profile.is_active
                            ? "Aktif (Klik untuk Suspend)"
                            : "Nonaktif (Klik untuk Aktifkan)"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Detail Sub-tabs */}
                  <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
                    <button
                      type="button"
                      onClick={() => setDetailTab("bookings")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                        detailTab === "bookings"
                          ? "bg-neon-purple text-white"
                          : "bg-obsidian text-slate-300 hover:text-white"
                      }`}
                    >
                      <CalendarCheck className="h-3.5 w-3.5" />
                      Riwayat Booking ({detailData.bookings.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTab("payments")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                        detailTab === "payments"
                          ? "bg-neon-purple text-white"
                          : "bg-obsidian text-slate-300 hover:text-white"
                      }`}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      Pembayaran Midtrans ({detailData.payments.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTab("reviews")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                        detailTab === "reviews"
                          ? "bg-neon-purple text-white"
                          : "bg-obsidian text-slate-300 hover:text-white"
                      }`}
                    >
                      <Star className="h-3.5 w-3.5" />
                      Ulasan ({detailData.reviews.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailTab("notifications")}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                        detailTab === "notifications"
                          ? "bg-neon-purple text-white"
                          : "bg-obsidian text-slate-300 hover:text-white"
                      }`}
                    >
                      <Bell className="h-3.5 w-3.5" />
                      Notifikasi ({detailData.notifications.length})
                    </button>
                  </div>

                  {/* SUB-TAB 1: BOOKINGS */}
                  {detailTab === "bookings" && (
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: "all", label: "Semua" },
                          { id: "active", label: "Booking Aktif" },
                          { id: "completed", label: "Selesai" },
                          { id: "cancelled", label: "Ditolak / Batal / Expired" },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() =>
                              setBookingFilter(
                                f.id as "all" | "active" | "completed" | "cancelled"
                              )
                            }
                            className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${
                              bookingFilter === f.id
                                ? "bg-neon-blue text-white"
                                : "border border-white/10 bg-obsidian text-slate-400"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>

                      {filteredDetailBookings.length === 0 ? (
                        <div className="rounded-2xl border border-white/10 bg-obsidian p-8 text-center text-xs text-slate-400">
                          Tidak ada data booking pada kategori ini.
                        </div>
                      ) : (
                        filteredDetailBookings.map((b) => (
                          <div
                            key={b.id}
                            className="flex flex-col justify-between gap-4 rounded-2xl border border-white/10 bg-obsidian p-4 md:flex-row md:items-center"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2.5">
                                <span className="font-mono text-xs font-bold text-neon-cyan">
                                  {b.booking_code}
                                </span>
                                <StatusBadge status={b.status} />
                                <span className="text-[11px] text-slate-500">
                                  Dibuat {new Date(b.created_at).toLocaleString("id-ID")}
                                </span>
                              </div>
                              <p className="font-display text-base font-bold text-white">
                                {b.rooms?.name || "Ruangan"} ({b.rooms?.category})
                              </p>
                              <p className="text-xs text-slate-300">
                                Jadwal: {formatDateID(b.booking_date)} •{" "}
                                {formatTimeRange(b.start_hour, b.duration_hours)} ({b.duration_hours} jam)
                              </p>
                              {b.notes && (
                                <p className="text-xs text-slate-400">
                                  Catatan: &ldquo;{b.notes}&rdquo;
                                </p>
                              )}
                              {b.rejection_reason && (
                                <p className="text-xs text-rose-400">
                                  Alasan penolakan: {b.rejection_reason}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-col items-start gap-2 md:items-end">
                              <p className="font-display text-base font-extrabold text-gradient-neon">
                                {formatIDR(b.total_price)}
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {(b.status === "Waiting Approval" || b.status === "Paid") && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onBookingAction(b.id, "Confirmed");
                                        await openMemberDetail(detailData.profile.id);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                                    >
                                      <CheckCircle2 className="h-3.5 w-3.5" /> Setujui
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onBookingAction(b.id, "Rejected");
                                        await openMemberDetail(detailData.profile.id);
                                      }}
                                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                                    >
                                      <XCircle className="h-3.5 w-3.5" /> Tolak
                                    </button>
                                  </>
                                )}
                                {b.status === "Confirmed" && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onBookingAction(b.id, "In Progress");
                                      await openMemberDetail(detailData.profile.id);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg bg-neon-purple px-2.5 py-1.5 text-[11px] font-bold text-white"
                                  >
                                    <Play className="h-3.5 w-3.5" /> Mulai Sesi
                                  </button>
                                )}
                                {b.status === "In Progress" && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onBookingAction(b.id, "Completed");
                                      await openMemberDetail(detailData.profile.id);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg bg-cyan-600 px-2.5 py-1.5 text-[11px] font-bold text-white"
                                  >
                                    <Flag className="h-3.5 w-3.5" /> Selesaikan
                                  </button>
                                )}
                                <Link
                                  href={`/payment/${b.id}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-[11px] text-slate-300 hover:text-white"
                                >
                                  <ExternalLink className="h-3 w-3" /> Transaksi
                                </Link>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 2: PAYMENTS */}
                  {detailTab === "payments" && (
                    <div className="overflow-x-auto rounded-2xl border border-white/10 bg-obsidian">
                      {detailData.payments.length === 0 ? (
                        <p className="p-8 text-center text-xs text-slate-400">
                          Belum ada transaksi pembayaran oleh member ini.
                        </p>
                      ) : (
                        <table className="w-full min-w-[600px] text-left text-xs">
                          <thead className="border-b border-white/10 uppercase text-slate-400">
                            <tr>
                              <th className="px-4 py-3">Order ID</th>
                              <th className="px-4 py-3">Kode Booking</th>
                              <th className="px-4 py-3">Nominal</th>
                              <th className="px-4 py-3">Metode</th>
                              <th className="px-4 py-3">Status</th>
                              <th className="px-4 py-3">Waktu Lunas</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {detailData.payments.map((p) => (
                              <tr key={p.id}>
                                <td className="px-4 py-3 font-mono text-neon-cyan">
                                  {p.order_id}
                                </td>
                                <td className="px-4 py-3 text-white">
                                  {p.bookings?.booking_code || "-"}
                                </td>
                                <td className="px-4 py-3 font-semibold text-white">
                                  {formatIDR(p.amount)}
                                </td>
                                <td className="px-4 py-3 uppercase text-slate-300">
                                  {p.payment_type || "snap"}
                                </td>
                                <td className="px-4 py-3 font-semibold uppercase text-emerald-300">
                                  {p.transaction_status}
                                </td>
                                <td className="px-4 py-3 text-slate-400">
                                  {p.paid_at
                                    ? new Date(p.paid_at).toLocaleString("id-ID")
                                    : "-"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 3: REVIEWS */}
                  {detailTab === "reviews" && (
                    <div className="space-y-3">
                      {detailData.reviews.length === 0 ? (
                        <p className="rounded-2xl border border-white/10 bg-obsidian p-8 text-center text-xs text-slate-400">
                          Member ini belum pernah memberikan ulasan ruangan.
                        </p>
                      ) : (
                        detailData.reviews.map((r) => (
                          <div
                            key={r.id}
                            className="rounded-2xl border border-white/10 bg-obsidian p-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-sm font-bold text-white">
                                {r.rooms?.name || "Ruangan PLAYZONE"}
                              </span>
                              <div className="flex items-center gap-1 text-amber-400">
                                {Array.from({ length: r.rating }).map((_, i) => (
                                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                                ))}
                              </div>
                            </div>
                            <p className="mt-2 text-xs text-slate-300">{r.comment}</p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {new Date(r.created_at).toLocaleString("id-ID")}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 4: NOTIFICATIONS */}
                  {detailTab === "notifications" && (
                    <div className="divide-y divide-white/5 rounded-2xl border border-white/10 bg-obsidian">
                      {detailData.notifications.length === 0 ? (
                        <p className="p-8 text-center text-xs text-slate-400">
                          Belum ada log notifikasi untuk member ini.
                        </p>
                      ) : (
                        detailData.notifications.map((n) => (
                          <div key={n.id} className="p-4">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-bold text-white">{n.title}</p>
                              <span className="text-[10px] text-slate-500">
                                {n.is_read ? "Dibaca" : "Belum dibaca"}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-300">{n.message}</p>
                            <p className="mt-1 text-[10px] text-slate-500">
                              {new Date(n.created_at).toLocaleString("id-ID")}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
