-- VOWLY: jalankan seluruh SQL ini di Supabase > SQL Editor.
-- Setiap undangan dimiliki satu akun admin. Data publik hanya bisa dibaca jika undangan diterbitkan.

create extension if not exists "pgcrypto";

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  groom_name text not null,
  bride_name text not null,
  groom_parents text,
  bride_parents text,
  quote text,
  cover_image text,
  akad_date timestamptz,
  akad_location text,
  akad_address text,
  reception_date timestamptz,
  reception_location text,
  reception_address text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.gallery (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  image_url text not null,
  caption text,
  created_at timestamptz not null default now()
);

create table if not exists public.rsvps (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null check (char_length(guest_name) between 1 and 100),
  guest_count int not null default 1 check (guest_count between 1 and 4),
  attendance text not null check (attendance in ('hadir','tidak_hadir')),
  created_at timestamptz not null default now()
);

create table if not exists public.wishes (
  id uuid primary key default gen_random_uuid(),
  invitation_id uuid not null references public.invitations(id) on delete cascade,
  guest_name text not null check (char_length(guest_name) between 1 and 100),
  message text not null check (char_length(message) between 1 and 500),
  approved boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.invitations enable row level security;
alter table public.gallery enable row level security;
alter table public.rsvps enable row level security;
alter table public.wishes enable row level security;

-- Invitations: pemilik dapat mengelola miliknya; publik hanya membaca yang published.
create policy "Owner can manage own invitations" on public.invitations
for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "Public can read published invitations" on public.invitations
for select to anon, authenticated
using (published = true);

-- Gallery: publik hanya melihat foto milik undangan yang published.
create policy "Owners manage own gallery" on public.gallery
for all to authenticated
using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()))
with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));

create policy "Public reads gallery of published invitations" on public.gallery
for select to anon, authenticated
using (exists (select 1 from public.invitations i where i.id = invitation_id and i.published = true));

-- RSVP: pengunjung dapat mengirim RSVP untuk undangan yang published; pemilik dapat membaca.
create policy "Public can submit RSVP to published invitations" on public.rsvps
for insert to anon, authenticated
with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.published = true));

create policy "Owners can read RSVP for own invitations" on public.rsvps
for select to authenticated
using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));

-- Ucapan: publik mengirim; publik membaca yang disetujui; pemilik dapat moderasi.
create policy "Public can submit wishes to published invitations" on public.wishes
for insert to anon, authenticated
with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.published = true));

create policy "Public reads approved wishes" on public.wishes
for select to anon, authenticated
using (approved = true and exists (select 1 from public.invitations i where i.id = invitation_id and i.published = true));

create policy "Owners manage wishes for own invitations" on public.wishes
for all to authenticated
using (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()))
with check (exists (select 1 from public.invitations i where i.id = invitation_id and i.owner_id = auth.uid()));

-- STORAGE:
-- Buat bucket bernama wedding-photos melalui Storage, set Public bucket.
-- Kebijakan upload berikut membatasi folder pertama pada UUID akun admin.
create policy "Admin uploads to own folder" on storage.objects
for insert to authenticated
with check (
  bucket_id = 'wedding-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
create policy "Public reads wedding photos" on storage.objects
for select to anon, authenticated
using (bucket_id = 'wedding-photos');
create policy "Admin deletes own photos" on storage.objects
for delete to authenticated
using (
  bucket_id = 'wedding-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
