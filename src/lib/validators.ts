import { z } from "zod";

export const registerSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "Nama lengkap minimal 3 karakter")
    .max(100, "Nama lengkap maksimal 100 karakter"),
  email: z.string().trim().email("Format email tidak valid"),
  phone: z
    .string()
    .trim()
    .min(8, "Nomor HP minimal 8 digit")
    .max(20, "Nomor HP maksimal 20 digit")
    .regex(/^[0-9+\-\s()]+$/, "Nomor HP hanya boleh berisi angka dan simbol telepon"),
  password: z
    .string()
    .min(8, "Password minimal 8 karakter")
    .max(72, "Password maksimal 72 karakter"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
});

export const createBookingSchema = z.object({
  roomId: z.string().uuid("ID ruangan tidak valid"),
  bookingDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
  startHour: z.number().int().min(10, "Jam buka 10:00 WIB").max(23, "Jam mulai maksimal 23:00 WIB"),
  durationHours: z.number().int().min(1, "Minimal durasi 1 jam").max(8, "Maksimal durasi 8 jam"),
  notes: z.string().max(300, "Catatan maksimal 300 karakter").optional().default(""),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["Confirmed", "Rejected", "In Progress", "Completed"]),
  rejectionReason: z.string().max(300).optional().default(""),
});

export const createRoomSchema = z.object({
  name: z.string().trim().min(3, "Nama ruangan minimal 3 karakter").max(100),
  category: z.enum(["Regular Room", "VIP Room", "Simulator Room"]),
  description: z.string().trim().min(10, "Deskripsi minimal 10 karakter").max(1000),
  pricePerHour: z.number().int().min(10000, "Harga per jam minimal Rp 10.000"),
  capacity: z.number().int().min(1).max(20),
  consoleType: z.string().trim().min(2).max(80),
  tvSpec: z.string().trim().min(2).max(100),
  imageUrl: z.string().trim().min(1),
  galleryUrls: z.array(z.string()).optional().default([]),
  status: z.enum(["available", "maintenance", "inactive"]).optional().default("available"),
  isFeatured: z.boolean().optional().default(false),
  facilities: z
    .array(
      z.object({
        name: z.string().trim().min(1),
        icon: z.string().trim().optional().default("sparkles"),
        description: z.string().trim().optional().default(""),
      })
    )
    .optional()
    .default([]),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(3).max(100).optional(),
  phone: z.string().trim().min(8).max(20).optional(),
  role: z.enum(["customer", "operator", "admin"]).optional(),
  isActive: z.boolean().optional(),
});

export const createGameSchema = z.object({
  title: z.string().trim().min(2).max(120),
  genre: z.string().trim().min(2).max(60),
  platform: z.enum(["PS5", "PS4", "PSVR2"]),
  maxPlayers: z.number().int().min(1).max(8),
  coverUrl: z.string().optional().default(""),
  isAvailable: z.boolean().optional().default(true),
});

export const createReviewSchema = z.object({
  bookingId: z.string().uuid("ID booking tidak valid"),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, "Ulasan minimal 5 karakter").max(500),
});

export const createPaymentSchema = z.object({
  bookingId: z.string().uuid("ID booking tidak valid"),
});
