-- Jalankan file ini di project Supabase MASTER (yang sama dengan tabel "GameConfig")
-- lewat Supabase Studio > SQL Editor.

create extension if not exists pgcrypto;

create table if not exists "AdminUser" (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

alter table "AdminUser" enable row level security;

-- Catatan keamanan:
-- Aplikasi ini memakai Supabase anon key di sisi server (route API) untuk baca/tulis
-- tabel ini karena tidak ada service role key yang dikonfigurasi. Policy di bawah
-- sengaja dibuat permissive (mirip pola auth lama yang password-nya hardcode di client)
-- supaya register/login jalan. Untuk keamanan lebih baik di production:
--   1) Tambahkan SUPABASE_SERVICE_ROLE_KEY di .env.local (server-only, jangan pakai prefix NEXT_PUBLIC_)
--   2) Ganti policy di bawah jadi "using (false)" dan akses tabel ini hanya lewat service role key.

drop policy if exists "AdminUser insert (register)" on "AdminUser";
create policy "AdminUser insert (register)"
  on "AdminUser" for insert
  to anon
  with check (true);

drop policy if exists "AdminUser select (login check)" on "AdminUser";
create policy "AdminUser select (login check)"
  on "AdminUser" for select
  to anon
  using (true);
