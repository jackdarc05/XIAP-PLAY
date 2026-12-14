import type { BookingStatus } from "@/types/database";

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatHour(hour: number): string {
  const normalized = hour % 24;
  return `${String(normalized).padStart(2, "0")}:00`;
}

export function formatTimeRange(startHour: number, durationHours: number): string {
  const endHour = startHour + durationHours;
  const endDisplay = endHour === 24 ? "24:00" : formatHour(endHour);
  return `${formatHour(startHour)} - ${endDisplay} WIB`;
}

export function formatDateID(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getBookingStatusBadgeClass(status: BookingStatus): string {
  switch (status) {
    case "Pending Payment":
      return "bg-amber-500/15 text-amber-300 border-amber-500/30";
    case "Paid":
    case "Waiting Approval":
      return "bg-blue-500/15 text-blue-300 border-blue-500/30";
    case "Confirmed":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
    case "In Progress":
      return "bg-purple-500/20 text-purple-300 border-purple-500/40";
    case "Completed":
      return "bg-cyan-500/15 text-cyan-300 border-cyan-500/30";
    case "Rejected":
    case "Cancelled":
      return "bg-rose-500/15 text-rose-300 border-rose-500/30";
    case "Expired":
      return "bg-zinc-500/20 text-zinc-400 border-zinc-600/30";
    default:
      return "bg-zinc-500/15 text-zinc-300 border-zinc-500/30";
  }
}

export function getJakartaTodayString(): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}
