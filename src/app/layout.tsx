import type { Metadata } from "next";
import { Inter, Orbitron } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
});

export const metadata: Metadata = {
  title: "PLAYZONE | Premium Private PlayStation Gaming Lounge",
  description:
    "Booking ruangan PlayStation 5 Pro, VIP Suite, dan Racing Simulator secara online dengan konfirmasi instan dan pembayaran aman.",
  keywords: [
    "PLAYZONE",
    "rental PS5",
    "booking ruangan PlayStation",
    "gaming lounge",
    "VIP gaming room",
    "racing simulator",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${inter.variable} ${orbitron.variable} dark`}>
      <body className="min-h-screen bg-void text-slate-100 antialiased selection:bg-neon-purple/40 selection:text-white">
        {children}
      </body>
    </html>
  );
}
