# Setup: Dynamic Game Registry

Sistem game sekarang disimpan di tabel `GameConfig` di 1 project Supabase "master", bukan lagi hardcode 5 pasang env var + array statis di kode.

## 1. Jalankan migration

Buka SQL Editor di project Supabase yang mau dijadikan "master" (boleh pakai salah satu project game yang sudah ada, atau bikin baru), lalu jalankan isi `supabase/migrations/001_game_config.sql`.

## 2. Isi env var master

Di `.env.local`, isi:

```
NEXT_PUBLIC_SUPABASE_URL_MASTER=
NEXT_PUBLIC_SUPABASE_ANON_KEY_MASTER=
```

dengan URL + anon key project master tadi.

## 3. Migrasi 5 game lama ke tabel GameConfig

Env var lama (`NEXT_PUBLIC_SUPABASE_URL_MOLE`, dst) masih ada di `.env.local` — dipakai sekali oleh script migrasi:

```
npm run seed:games
```

Script ini membaca `.env.local` dan insert baris `mole`, `memory`, `quiz`, `catch-standard`, `scream` ke `GameConfig`.

## 4. Jalankan app

```
npm run dev
```

Dropdown game di header sekarang keluar dari tabel `GameConfig`. Tab baru "Kelola Game" dipakai untuk tambah/edit/nonaktifkan/hapus game — tanpa ubah kode atau deploy ulang.

## 5. (Opsional) Bersihkan env lama

Setelah dicek semua game jalan normal, 10 env var lama (`_MOLE`, `_CATCH`, `_MEMORY`, `_SCREAM`, `_QUIZ`) sudah tidak dipakai kode manapun dan boleh dihapus dari `.env.local`.
