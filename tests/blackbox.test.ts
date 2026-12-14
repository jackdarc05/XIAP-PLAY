import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  generateMidtransSignature,
  verifyMidtransSignature,
  mapMidtransStatus,
} from "../src/lib/midtrans";
import {
  registerSchema,
  createBookingSchema,
  updateBookingStatusSchema,
  updateUserSchema,
} from "../src/lib/validators";
import { formatIDR, formatTimeRange } from "../src/lib/utils";

describe("PLAYZONE Core Security & Business Logic Black-Box Suite", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("Validates registration input and rejects weak passwords or invalid email", () => {
    const valid = registerSchema.safeParse({
      fullName: "Andi Gamer",
      email: "andi@playzone.id",
      phone: "081234567890",
      password: "Password123!",
    });
    expect(valid.success).toBe(true);

    const invalidPass = registerSchema.safeParse({
      fullName: "Andi",
      email: "bademail",
      phone: "123",
      password: "short",
    });
    expect(invalidPass.success).toBe(false);
  });

  it("Enforces operating hours (10:00-23:00) and duration (1-8h) on booking schema", () => {
    const ok = createBookingSchema.safeParse({
      roomId: "11111111-1111-4111-8111-111111111101",
      bookingDate: "2026-12-20",
      startHour: 14,
      durationHours: 3,
      notes: "Siapkan EA FC 25",
    });
    expect(ok.success).toBe(true);

    const beforeOpen = createBookingSchema.safeParse({
      roomId: "11111111-1111-4111-8111-111111111101",
      bookingDate: "2026-12-20",
      startHour: 8,
      durationHours: 2,
    });
    expect(beforeOpen.success).toBe(false);

    const tooLong = createBookingSchema.safeParse({
      roomId: "11111111-1111-4111-8111-111111111101",
      bookingDate: "2026-12-20",
      startHour: 12,
      durationHours: 10,
    });
    expect(tooLong.success).toBe(false);
  });

  it("Verifies authentic Midtrans SHA-512 signature and rejects tampered payload", () => {
    const serverKey = "SB-Mid-server-TEST-KEY";
    const orderId = "PAY-PZ-261214-ABC123-99999";
    const statusCode = "200";
    const grossAmount = "150000.00";

    const validSig = generateMidtransSignature(
      orderId,
      statusCode,
      grossAmount,
      serverKey
    );

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount,
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(true);

    expect(
      verifyMidtransSignature({
        orderId,
        statusCode,
        grossAmount: "1000.00",
        signatureKey: validSig,
        serverKey,
      })
    ).toBe(false);
  });

  it("Maps Midtrans transaction statuses accurately to PLAYZONE booking statuses", () => {
    expect(mapMidtransStatus("settlement")).toEqual({
      paymentStatus: "settlement",
      bookingStatus: "Waiting Approval",
      isPaid: true,
    });

    expect(mapMidtransStatus("capture", "challenge")).toEqual({
      paymentStatus: "pending",
      bookingStatus: "Pending Payment",
      isPaid: false,
    });

    expect(mapMidtransStatus("expire")).toEqual({
      paymentStatus: "expire",
      bookingStatus: "Expired",
      isPaid: false,
    });

    expect(mapMidtransStatus("deny")).toEqual({
      paymentStatus: "deny",
      bookingStatus: "Cancelled",
      isPaid: false,
    });
  });

  it("Formats IDR currency and WIB time range accurately", () => {
    expect(formatIDR(120000)).toContain("120.000");
    expect(formatTimeRange(14, 3)).toBe("14:00 - 17:00 WIB");
    expect(formatTimeRange(22, 2)).toBe("22:00 - 24:00 WIB");
  });

  it("Validates booking status transitions schema and user update schema", () => {
    expect(
      updateBookingStatusSchema.safeParse({ status: "Confirmed" }).success
    ).toBe(true);
    expect(
      updateBookingStatusSchema.safeParse({ status: "Pending Payment" }).success
    ).toBe(false);
    expect(
      updateUserSchema.safeParse({ role: "admin" }).success
    ).toBe(true);
  });
});
