-- AMLA database schema. Run this in the Supabase SQL editor.

create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.datasets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  storage_path text,
  row_count integer,
  column_count integer,
  target_column text,
  created_at timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  run_id text not null unique,
  dataset_name text not null,
  target_column text,
  task text,
  algorithm text,
  metrics jsonb,
  payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.run_steps (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.agent_runs(id) on delete cascade,
  step_index integer not null,
  title text not null,
  status text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.models (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  run_id uuid references public.agent_runs(id) on delete set null,
  name text not null,
  algorithm text not null,
  artifact_path text,
  metrics jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists datasets_user_created_idx on public.datasets(user_id, created_at desc);
create index if not exists agent_runs_user_created_idx on public.agent_runs(user_id, created_at desc);
create index if not exists run_steps_run_idx on public.run_steps(run_id, step_index);
create index if not exists models_user_created_idx on public.models(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.datasets enable row level security;
alter table public.agent_runs enable row level security;
alter table public.run_steps enable row level security;
alter table public.models enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);

drop policy if exists "datasets_own" on public.datasets;
create policy "datasets_own" on public.datasets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "runs_own" on public.agent_runs;
create policy "runs_own" on public.agent_runs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "steps_own_run" on public.run_steps;
create policy "steps_own_run" on public.run_steps for all using (
  exists (select 1 from public.agent_runs r where r.id = run_id and r.user_id = auth.uid())
) with check (
  exists (select 1 from public.agent_runs r where r.id = run_id and r.user_id = auth.uid())
);

drop policy if exists "models_own" on public.models;
create policy "models_own" on public.models for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into storage.buckets (id, name, public)
values ('datasets', 'datasets', false), ('models', 'models', false)
on conflict (id) do nothing;

drop policy if exists "dataset_files_own" on storage.objects;
create policy "dataset_files_own" on storage.objects for all
  using (bucket_id = 'datasets' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'datasets' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "model_files_own" on storage.objects;
create policy "model_files_own" on storage.objects for all
  using (bucket_id = 'models' and auth.uid()::text = (storage.foldername(name))[1])
  with check (bucket_id = 'models' and auth.uid()::text = (storage.foldername(name))[1]);
