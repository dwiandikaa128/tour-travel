-- ============================================================================
-- DOKUMENTASI SKEMA DATABASE & RLS POLICY SUPABASE
-- Proyek: Website Tour & Travel (Tugas Kuliah)
-- Catatan: Tabel, RLS, bucket storage, dan akun admin sudah dibuat di project
-- Supabase. File ini berfungsi sebagai dokumentasi struktur database.
-- ============================================================================

-- Ekstensi UUID (biasanya sudah aktif secara default di Supabase)
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABEL PACKAGES (Paket Wisata)
-- ----------------------------------------------------------------------------
create table if not exists public.packages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  destination text not null,
  duration_days integer not null check (duration_days > 0),
  price numeric(12, 0) not null check (price >= 0),
  short_description text,
  description text,
  itinerary text,
  includes text,
  excludes text,
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Index untuk mempercepat pencarian berdasarkan slug dan status aktif
create index if not exists idx_packages_slug on public.packages (slug);
create index if not exists idx_packages_is_active on public.packages (is_active);

-- ----------------------------------------------------------------------------
-- 2. TABEL BOOKINGS (Data Pemesanan)
-- ----------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text not null unique,
  package_id uuid not null references public.packages (id) on delete restrict,
  customer_name text not null,
  phone text not null,
  email text,
  travel_date date not null,
  participants integer not null check (participants > 0),
  total_price numeric(12, 0) not null check (total_price >= 0),
  notes text,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now()
);

-- Index untuk pencarian kode booking, status, dan relasi paket
create index if not exists idx_bookings_code on public.bookings (booking_code);
create index if not exists idx_bookings_status on public.bookings (status);
create index if not exists idx_bookings_package_id on public.bookings (package_id);

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.packages enable row level security;
alter table public.bookings enable row level security;

-- Policy untuk anon (pengunjung publik):
-- Hanya boleh membaca paket yang aktif (is_active = true)
create policy "Publik boleh melihat paket aktif"
  on public.packages
  for select
  to anon
  using (is_active = true);

-- Pengunjung publik hanya boleh membuat booking baru (INSERT),
-- TIDAK boleh membaca (SELECT) daftar booking milik siapa pun
create policy "Publik boleh membuat booking baru"
  on public.bookings
  for insert
  to anon
  with check (true);

-- Policy untuk authenticated (admin yang sudah login):
-- Akses penuh ke tabel packages
create policy "Admin akses penuh packages"
  on public.packages
  for all
  to authenticated
  using (true)
  with check (true);

-- Akses penuh ke tabel bookings
create policy "Admin akses penuh bookings"
  on public.bookings
  for all
  to authenticated
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 4. STORAGE BUCKET: package-images (Public)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('package-images', 'package-images', true)
on conflict (id) do nothing;

-- Siapa saja boleh melihat gambar paket (public read)
create policy "Gambar paket dapat dilihat publik"
  on storage.objects
  for select
  to public
  using (bucket_id = 'package-images');

-- Hanya admin (authenticated) yang boleh upload, update, dan hapus gambar
create policy "Admin boleh upload gambar paket"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'package-images');

create policy "Admin boleh ubah gambar paket"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'package-images')
  with check (bucket_id = 'package-images');

create policy "Admin boleh hapus gambar paket"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'package-images');
