-- RAS Auto Sales / Andino dealer platform
-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- ---------- tables ----------
create table if not exists public.vehicles (
  id            uuid primary key default gen_random_uuid(),
  stock         text,
  vin           text,
  year          int,
  make          text,
  model         text,
  trim          text,
  body_style    text,
  engine        text,
  transmission  text,
  drivetrain    text,
  fuel          text,
  ext_color     text,
  int_color     text,
  mileage       int,
  price         numeric(10,2),
  title_status  text default 'Clean',
  as_is         boolean not null default false,
  descriptors   text[] not null default '{}',
  badges        text[] not null default '{}',   -- stickers shown on the photo (New Arrival, One Owner...)
  features      text,
  description   text,
  photos        jsonb not null default '[]'::jsonb,   -- [{ "url": "...", "path": "..." }], first = cover
  status        text not null default 'draft' check (status in ('draft','available','pending','sold')),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  sold_at       timestamptz
);
create index if not exists vehicles_status_idx on public.vehicles (status, created_at desc);

create table if not exists public.settings (
  id   int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb
);
insert into public.settings (id) values (1) on conflict do nothing;

-- Staff who may edit. Add a row for each login you create (see README).
create table if not exists public.staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name    text,
  added_at timestamptz not null default now()
);

create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff where user_id = auth.uid());
$$;

-- ---------- row level security ----------
alter table public.vehicles enable row level security;
alter table public.settings enable row level security;
alter table public.staff    enable row level security;

drop policy if exists "public reads listed vehicles" on public.vehicles;
create policy "public reads listed vehicles" on public.vehicles
  for select using (status <> 'draft' or public.is_staff());

drop policy if exists "staff manage vehicles" on public.vehicles;
create policy "staff manage vehicles" on public.vehicles
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "public reads settings" on public.settings;
create policy "public reads settings" on public.settings for select using (true);

drop policy if exists "staff manage settings" on public.settings;
create policy "staff manage settings" on public.settings
  for all to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "staff see staff" on public.staff;
create policy "staff see staff" on public.staff for select to authenticated using (public.is_staff());

-- ---------- photo storage ----------
insert into storage.buckets (id, name, public)
values ('vehicle-photos', 'vehicle-photos', true)
on conflict (id) do nothing;

drop policy if exists "staff upload photos" on storage.objects;
create policy "staff upload photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'vehicle-photos' and public.is_staff());

drop policy if exists "staff change photos" on storage.objects;
create policy "staff change photos" on storage.objects
  for update to authenticated using (bucket_id = 'vehicle-photos' and public.is_staff());

drop policy if exists "staff delete photos" on storage.objects;
create policy "staff delete photos" on storage.objects
  for delete to authenticated using (bucket_id = 'vehicle-photos' and public.is_staff());
