-- SupplyPep migration 0001 — foundation
-- Extensions, admin identity, and the operational event log.
-- Catalog/commerce tables arrive with their phases (docs/DATABASE.md is the map).
-- Conventions: uuid PKs, timestamptz, integer-cents money, RLS default-deny.

create extension if not exists citext;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- admins
-- Authorization source of truth for /admin. A row here + a Supabase Auth
-- session = admin. Rows are managed manually (Supabase Studio / SQL) in V1.
create table public.admins (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  email        citext not null unique,
  role         text not null default 'owner' check (role in ('owner', 'staff')),
  created_at   timestamptz not null default now()
);

alter table public.admins enable row level security;

-- An authenticated admin may read the admins table (needed by the app's own
-- authorization check); nobody writes through the API roles.
create policy admins_select_self
  on public.admins for select
  to authenticated
  using (auth_user_id = (select auth.uid()));

-- ---------------------------------------------------------------- app_events
-- Append-only operational audit log (checkout, webhook, email, inventory,
-- shipping, admin scopes). Written by server code; readable by admins via
-- server code. No API-role policies at all: default-deny means anon and
-- authenticated cannot touch it; server code reaches it through privileged
-- connections (docs/SECURITY.md §2).
create table public.app_events (
  id         uuid primary key default gen_random_uuid(),
  scope      text not null check (scope in ('checkout','webhook','email','inventory','shipping','admin','system')),
  level      text not null default 'info' check (level in ('info','warn','error')),
  order_id   uuid,
  message    text not null,
  data       jsonb,
  created_at timestamptz not null default now()
);

create index app_events_created_at_idx on public.app_events (created_at desc);
create index app_events_order_id_idx on public.app_events (order_id) where order_id is not null;

alter table public.app_events enable row level security;
-- (no policies: default deny for anon/authenticated by design)
