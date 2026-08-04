-- ============================================================================
-- JALANKAN INI DI SQL EDITOR SUPABASE, DI 2 PROJECT INI SECARA TERPISAH:
--   1) Project Quiz Game
--   2) Project Whac-A-Mole Game
-- (Aman dijalankan berkali-kali, semua pakai IF NOT EXISTS / DROP POLICY IF EXISTS)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- FIX 1: Tambah policy DELETE yang selama ini belum ada di tabel leaderboard
-- (ini penyebab tombol "Hapus Leaderboard" di dashboard kelihatan sukses
-- tapi datanya tetap ada — RLS diam-diam menolak DELETE tanpa policy ini)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Allow public delete access" ON public.leaderboard;
CREATE POLICY "Allow public delete access" ON public.leaderboard FOR DELETE USING (true);

-- ----------------------------------------------------------------------------
-- FIX 2: Tabel audit log reset leaderboard — polanya sama seperti
-- "DeviceResetLog" yang sudah ada untuk reset hardware.
-- Setiap kali admin klik "Hapus Leaderboard" di dashboard, satu baris baru
-- otomatis tercatat di sini (siapa yang reset, kapan, alasan, berapa baris
-- yang terhapus).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public."LeaderboardResetLog" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "tableName" TEXT NOT NULL DEFAULT 'leaderboard',
  "deletedCount" INTEGER NOT NULL DEFAULT 0,
  "reason" TEXT DEFAULT NULL,
  "resetBy" TEXT DEFAULT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "idx_leaderboardresetlog_createdat"
  ON public."LeaderboardResetLog" ("createdAt" DESC);

ALTER TABLE public."LeaderboardResetLog" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public select for LeaderboardResetLog" ON public."LeaderboardResetLog";
CREATE POLICY "Allow public select for LeaderboardResetLog"
  ON public."LeaderboardResetLog" FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public insert for LeaderboardResetLog" ON public."LeaderboardResetLog";
CREATE POLICY "Allow public insert for LeaderboardResetLog"
  ON public."LeaderboardResetLog" FOR INSERT WITH CHECK (true);

-- Sengaja TIDAK dikasih policy UPDATE/DELETE untuk "LeaderboardResetLog"
-- supaya riwayat audit ini tidak bisa diubah/dihapus dari sisi aplikasi
-- (immutable log), sama seperti perlakuan "DeviceResetLog".
