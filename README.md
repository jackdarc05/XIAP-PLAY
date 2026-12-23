# PLAYZONE — Full-Stack PlayStation Gaming Lounge Booking System

Aplikasi website full-stack **PLAYZONE** menggunakan **Next.js App Router**, **React**, **TypeScript**, **Tailwind CSS**, **Supabase** (PostgreSQL, Auth, Storage, Realtime, RLS), dan **Midtrans Snap Sandbox**.

## Cara Menjalankan Project Secara Lokal

### 1. Prasyarat
- **Node.js 20+ (LTS)** dan **npm**
- Akun **Supabase** (https://supabase.com)
- Akun **Midtrans Sandbox** (https://dashboard.sandbox.midtrans.com)

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Konfigurasi Database Supabase
1. Buat project baru di Supabase Dashboard.
2. Buka **SQL Editor** dan jalankan secara berurutan:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_seed_data.sql`

### 4. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env.local` dan isi seluruh nilai berikut:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxxxxxxxxxxxxx
NEXT_PUBLIC_MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxxxxxxxxxxxxxx
MIDTRANS_IS_PRODUCTION=false

NEXT_PUBLIC_APP_URL=http://localhost:3000
```
The publishable key is safe to use in the browser. Keep `SUPABASE_SERVICE_ROLE_KEY`
server-side only; never expose it in client code or commit it to Git.

### 5. Jalankan Development Server
```bash
npm run dev
```
Buka browser di `http://localhost:3000`.

### 6. Jalankan Pengujian & Build
```bash
npm run typecheck
npm test
npm run build
```

## Deployment ke Vercel
1. Push repository ini ke GitHub.
2. Import repository di Vercel (`https://vercel.com/new`).
3. Masukkan seluruh Environment Variables (`.env.local`) ke Vercel Project Settings -> Environment Variables, dan ubah `NEXT_PUBLIC_APP_URL` menjadi URL domain Vercel Anda (mis. `https://playzone-app.vercel.app`).
4. Deploy.
5. Buka **Midtrans Sandbox Dashboard -> Settings -> Payment -> Notification URL**, lalu isi:
   `https://playzone-app.vercel.app/api/payments/webhook`
