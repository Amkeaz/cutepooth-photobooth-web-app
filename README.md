# cutepooth

Aplikasi web **Solo & Async Couple Photobooth** bergaya Korean Life4Cuts dengan enkripsi End-to-End (E2EE) di browser.

## Fitur Utama
- **Mode Solo Booth:** Single Cut (1 foto), Life4Cuts Strip (4 foto), dan Grid 2×2.
- **Mode Couple Link (Async):**
  1. Kamu foto duluan di sisi kiri (`Couple Duo 1×2`, `Couple Strip 4 Baris`, atau `Couple Grid 2×2`).
  2. Buat link pendek privat (`/c/kode#kunci`) terenkripsi **AES-GCM** di browser.
  3. Pasangan membuka link dan berpose di **live split-screen** sambil melihat gayamu + **Ghost Pose Guide** transparan untuk menyamakan pose.
  4. Foto otomatis menyatu, bisa ganti tema frame, download PNG resolusi tinggi / cetak, dan kirim balik link hasil ke kamu.
- **Kontrol Privasi:** Link otomatis kedaluwarsa dalam 24 jam, mendukung mode **single-use**, dan tombol **Hapus Link Sekarang**.
- **Koleksi Frame:** Classic, Cute Pastel, Romantic, Cool (termasuk Noir Film 35mm bersprocket), dan Pattern (Gingham, Polkadot, Stripes, Checkerboard).

## Menjalankan Secara Lokal
```bash
npm install
npm run dev
```

Tanpa konfigurasi `.env`, `cutepooth` otomatis berjalan dengan **Mode Uji Lokal (IndexedDB)** sehingga kamu bisa langsung mengetes alur kirim link & buka di tab lain pada browser yang sama.

## Menghubungkan Supabase Free Tier (Untuk Berbagi Lintas Perangkat)
1. Buat proyek gratis di Supabase.
2. Buka **SQL Editor** di dashboard Supabase, lalu jalankan isi file `supabase/schema.sql`.
3. Salin `.env.example` menjadi `.env`, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dari **Project Settings -> API**.
4. Restart server dev (`npm run dev`).
