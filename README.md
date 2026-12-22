# NGOJEKYUK — Super-App Transportasi & Layanan On-Demand

Aplikasi web mobile-first super-app (RideBike, RideCar, Food, Send) menggunakan Next.js 14 App Router, TypeScript, Tailwind CSS, Framer Motion, Prisma + MySQL, NextAuth, Leaflet + OpenStreetMap + OSRM, dan Server-Sent Events (SSE).

## Fitur Utama
- **Mobile-First Native Feel**: Container max-width 480px, animasi Framer Motion, bottom sheet spring physics (drag-to-dismiss), skeleton loading, dark mode, dan PWA manifest.
- **Layanan**:
  - **RideBike & RideCar**: Pencarian alamat Nominatim, pin di peta, rute & estimasi tarif via OSRM, radar pencarian driver, tracking realtime dengan interpolasi marker halus, chat & telepon driver, rating + tip + struk.
  - **Food**: Daftar resto, kategori, keranjang belanja (Zustand), checkout & tracking pengantaran.
  - **Send**: Kirim barang/paket dengan detail penerima & tracking.
- **Mode Simulasi Driver Otomatis**: Tanpa perlu driver asli, sistem otomatis menugaskan driver dummy yang bergerak di sepanjang rute OSRM dan memperbarui status secara berkala via SSE.
- **Mitra Driver (`/driver`)**: Toggle Online/Offline, modal order masuk dengan countdown 15 detik, navigasi peta, update status per tahap, dan chart pendapatan mingguan.
- **Admin Panel (`/admin`)**: Statistik pendapatan & order, monitoring order live, verifikasi driver, kelola tarif/surge, promo/voucher, dan user.

## Cara Install & Menjalankan

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Siapkan MySQL & Environment Variables**:
   Salin `.env.example` menjadi `.env` dan sesuaikan `DATABASE_URL` MySQL kamu:
   ```bash
   cp .env.example .env
   ```
   Pastikan database `ngojekyuk` sudah dibuat di MySQL:
   ```sql
   CREATE DATABASE ngojekyuk;
   ```

3. **Migrasi & Seed Database**:
   ```bash
   npx prisma db push
   npm run db:seed
   ```

4. **Jalankan Aplikasi**:
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000).

## Akun Demo (Hasil Seed)
Semua akun menggunakan password: `password123` (juga tersedia tombol **1-Klik Login** di halaman `/login`):
- **Customer**: `budi@ngojekyuk.id`, `siti@ngojekyuk.id`, `andi@ngojekyuk.id`
- **Driver**: `driver1@ngojekyuk.id` s/d `driver5@ngojekyuk.id`
- **Admin**: `admin@ngojekyuk.id`
