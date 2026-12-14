import React from "react";
import { getBookingStatusBadgeClass } from "@/lib/utils";
import type { BookingStatus } from "@/types/database";

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getBookingStatusBadgeClass(
        status
      )}`}
    >
      {status}
    </span>
  );
}
