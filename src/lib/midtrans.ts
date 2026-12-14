import crypto from "crypto";
import type { BookingStatus, PaymentTransactionStatus } from "@/types/database";

export interface MidtransSnapRequest {
  orderId: string;
  grossAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  itemId: string;
  itemName: string;
  appUrl: string;
  bookingId: string;
}

export interface MidtransSnapResponse {
  token: string;
  redirect_url: string;
}

export function getMidtransSnapApiBase(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/v1"
    : "https://app.sandbox.midtrans.com/snap/v1";
}

export function getMidtransSnapScriptUrl(): string {
  const isProd = process.env.MIDTRANS_IS_PRODUCTION === "true";
  return isProd
    ? "https://app.midtrans.com/snap/snap.js"
    : "https://app.sandbox.midtrans.com/snap/snap.js";
}

export async function createMidtransSnapTransaction(
  payload: MidtransSnapRequest
): Promise<MidtransSnapResponse> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error("MIDTRANS_SERVER_KEY belum dikonfigurasi di server.");
  }

  const authHeader = Buffer.from(`${serverKey}:`).toString("base64");
  const endpoint = `${getMidtransSnapApiBase()}/transactions`;

  const body = {
    transaction_details: {
      order_id: payload.orderId,
      gross_amount: Math.round(payload.grossAmount),
    },
    item_details: [
      {
        id: payload.itemId,
        price: Math.round(payload.grossAmount),
        quantity: 1,
        name: payload.itemName.slice(0, 50),
      },
    ],
    customer_details: {
      first_name: payload.customerName,
      email: payload.customerEmail,
      phone: payload.customerPhone || undefined,
    },
    callbacks: {
      finish: `${payload.appUrl}/payment/${payload.bookingId}?midtrans=finish`,
      error: `${payload.appUrl}/payment/${payload.bookingId}?midtrans=error`,
      pending: `${payload.appUrl}/payment/${payload.bookingId}?midtrans=pending`,
    },
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (!response.ok || !data?.token) {
    const errorMsg =
      Array.isArray(data?.error_messages)
        ? data.error_messages.join(", ")
        : data?.message || "Gagal membuat transaksi Midtrans Snap.";
    throw new Error(errorMsg);
  }

  return {
    token: data.token as string,
    redirect_url: data.redirect_url as string,
  };
}

/**
 * Generates expected Midtrans SHA-512 signature:
 * sha512(order_id + status_code + gross_amount + serverKey)
 */
export function generateMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string
): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest("hex");
}

/**
 * Constant-time signature verification for Midtrans webhook callbacks.
 */
export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
  serverKey?: string;
}): boolean {
  const key = params.serverKey ?? process.env.MIDTRANS_SERVER_KEY;
  if (!key || !params.signatureKey) return false;

  const expected = generateMidtransSignature(
    params.orderId,
    params.statusCode,
    params.grossAmount,
    key
  );

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(params.signatureKey.toLowerCase(), "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}

/**
 * Maps Midtrans transaction_status + fraud_status to authoritative PLAYZONE payment & booking statuses.
 */
export function mapMidtransStatus(
  transactionStatus: string,
  fraudStatus?: string
): {
  paymentStatus: PaymentTransactionStatus;
  bookingStatus: BookingStatus | null;
  isPaid: boolean;
} {
  switch (transactionStatus) {
    case "capture":
      if (fraudStatus === "challenge") {
        return {
          paymentStatus: "pending",
          bookingStatus: "Pending Payment",
          isPaid: false,
        };
      }
      return {
        paymentStatus: "capture",
        bookingStatus: "Waiting Approval",
        isPaid: true,
      };
    case "settlement":
      return {
        paymentStatus: "settlement",
        bookingStatus: "Waiting Approval",
        isPaid: true,
      };
    case "pending":
      return {
        paymentStatus: "pending",
        bookingStatus: "Pending Payment",
        isPaid: false,
      };
    case "deny":
      return {
        paymentStatus: "deny",
        bookingStatus: "Cancelled",
        isPaid: false,
      };
    case "cancel":
      return {
        paymentStatus: "cancel",
        bookingStatus: "Cancelled",
        isPaid: false,
      };
    case "expire":
      return {
        paymentStatus: "expire",
        bookingStatus: "Expired",
        isPaid: false,
      };
    default:
      return {
        paymentStatus: "failure",
        bookingStatus: "Cancelled",
        isPaid: false,
      };
  }
}
