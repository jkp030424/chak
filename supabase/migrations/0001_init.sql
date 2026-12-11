-- 착: 테이블, RLS, Storage 버킷과 정책
-- Supabase 대시보드 > SQL Editor 에 붙여넣고 Run 한 번만 실행하면 된다.
-- 여러 번 실행해도 안전하다.

-- ---------------------------------------------------------------
-- 1. 테이블
-- ---------------------------------------------------------------

create table if not exists public.body_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  image_path text not null,
  consented_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id) -- 사용자당 정면 사진 1장
);

create table if not exists public.garments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  category text not null check (category in ('top', 'bottom')),
  original_path text not null,
  cutout_path text,
  created_at timestamptz not null default now()
);

create table if not exists public.tryons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  body_photo_id uuid references public.body_photos (id) on delete cascade,
  top_garment_id uuid references public.garments (id) on delete set null,
  bottom_garment_id uuid references public.garments (id) on delete set null,
  temp_top_path text,
  temp_bottom_path text,
  result_path text,
  model text check (model in ('idm-vton', 'fashn')),
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  step text,
  prediction_id text,
  error text,
  duration_ms integer,
  created_at timestamptz not null default now()
);

create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  tryon_id uuid not null references public.tryons (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

create index if not exists garments_user_category_idx on public.garments (user_id, category, created_at desc);
create index if not exists tryons_user_idx on public.tryons (user_id, created_at desc);
create index if not exists outfits_user_rating_idx on public.outfits (user_id, rating desc, created_at desc);

-- ---------------------------------------------------------------
-- 2. RLS: 본인 행만 읽고 쓴다
-- ---------------------------------------------------------------

alter table public.body_photos enable row level security;
alter table public.garments enable row level security;
alter table public.tryons enable row level security;
alter table public.outfits enable row level security;

do $$
declare
  t text;
begin
  foreach t in array array['body_photos', 'garments', 'tryons', 'outfits'] loop
    execute format('drop policy if exists "%s_select_own" on public.%I', t, t);
    execute format('drop policy if exists "%s_insert_own" on public.%I', t, t);
    execute format('drop policy if exists "%s_update_own" on public.%I', t, t);
    execute format('drop policy if exists "%s_delete_own" on public.%I', t, t);

    execute format(
      'create policy "%s_select_own" on public.%I for select to authenticated using (auth.uid() = user_id)',
      t, t);
    execute format(
      'create policy "%s_insert_own" on public.%I for insert to authenticated with check (auth.uid() = user_id)',
      t, t);
    execute format(
      'create policy "%s_update_own" on public.%I for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',
      t, t);
    execute format(
      'create policy "%s_delete_own" on public.%I for delete to authenticated using (auth.uid() = user_id)',
      t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------
-- 3. Storage 버킷 (전부 비공개)
-- ---------------------------------------------------------------

insert into storage.buckets (id, name, public)
values
  ('photos', 'photos', false),
  ('garments', 'garments', false),
  ('temp', 'temp', false),
  ('results', 'results', false)
on conflict (id) do update set public = false;

-- ---------------------------------------------------------------
-- 4. Storage 정책: 경로의 첫 칸이 본인 user_id인 파일만
--    경로 규칙: {user_id}/파일이름
-- ---------------------------------------------------------------

do $$
declare
  b text;
begin
  foreach b in array array['photos', 'garments', 'temp', 'results'] loop
    execute format('drop policy if exists "%s_own_folder" on storage.objects', b);
    execute format($p$
      create policy "%s_own_folder" on storage.objects
        for all to authenticated
        using (bucket_id = %L and (storage.foldername(name))[1] = auth.uid()::text)
        with check (bucket_id = %L and (storage.foldername(name))[1] = auth.uid()::text)
    $p$, b, b, b);
  end loop;
end $$;
