# Perubahan (Update Ini)

## 1. Satu pintu masuk + Register/Login pakai JWT
- `/sales` **dihapus total**. Sekarang cuma ada satu pintu masuk: `/login`.
- Di `/login` ada 2 tab: **Masuk** dan **Daftar Akun** — cukup nama + password (min. 6 karakter).
- Sesi disimpan sebagai JWT di cookie `httpOnly` (`mjs_session`), diverifikasi oleh middleware (`src/proxy.ts`).
- Endpoint baru: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.

### Setup wajib sebelum dipakai
1. Buka Supabase Studio project **master** (yang sama dengan tabel `GameConfig`) → SQL Editor.
2. Jalankan isi file `supabase/migrations/002_admin_users.sql` untuk membuat tabel `AdminUser`.
3. Pastikan `.env.local` punya `JWT_SECRET` (sudah otomatis di-generate & ditambahkan). **Jangan commit `.env.local` ke git publik.**
4. (Opsional, lebih aman) Tambahkan `SUPABASE_SERVICE_ROLE_KEY` lalu perketat RLS policy di migration — baca catatan keamanan di file migration-nya.

## 2. Responsif + PWA
- Manifest baru `public/manifest.json` + service worker `public/sw.js` untuk seluruh app (bukan cuma sales).
- Header dashboard sekarang wrap rapi di layar kecil (HP).
- Bisa di-"Install" ke homescreen dari browser (Chrome: tombol install otomatis; iOS Safari: Share → Add to Home Screen).

## 3. Halaman Sales dihapus
- Folder `src/app/sales`, `public/sales-manifest.json`, `public/sw-sales.js` sudah dihapus.
- Link "Buka Halaman Sales" di tab Kode Aktivasi juga dihapus.

## 4. Filter tanggal pakai kalender
- Input tanggal (`type="date"`) sudah otomatis buka kalender bawaan browser/HP — bukan ketik manual.
- Ditambah styling supaya ikon kalender kelihatan jelas di tema gelap.

## 5. Export CSV rapi + Export PDF
- CSV dirapikan: escaping benar, kolom konsisten, tidak ada data berantakan.
- Tombol baru **Export PDF** (pakai `jspdf` + `jspdf-autotable`) — tabel leaderboard rapi lengkap dengan judul, periode filter, dan waktu generate.

## 6. Reset Leaderboard = hapus permanen
- Tombol "Reset Leaderboard" diganti jadi "Hapus Leaderboard" dan sekarang **benar-benar menghapus** data dari Supabase (bukan arsip). Tidak bisa dikembalikan lagi — modal konfirmasi sudah memperjelas ini.

## 7. Game terpilih tetap saat refresh
- Game yang lagi dipilih disimpan ke `localStorage`. Refresh halaman tidak lagi balik ke game default.

## 8. Alert konfirmasi saat logout
- Klik tombol Logout sekarang memunculkan modal konfirmasi dulu sebelum benar-benar keluar.

---

### Instalasi
```bash
npm install
npm run dev
```

Catatan: build sempat dites di sandbox ini dan lolos type-check (`tsc --noEmit`); satu-satunya kegagalan `npm run build` di sandbox murni karena sandbox tidak bisa akses `fonts.googleapis.com` (network dibatasi) — di environment normal/Vercel ini akan berjalan normal.
