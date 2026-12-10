-- Run in Supabase SQL editor. Never place a service-role key in this website.
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('contact', 'party', 'newsletter')),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.enquiries enable row level security;

-- Visitors may submit only. Reading submitted enquiries is limited to authenticated
-- management users; restrict this policy to a verified staff identity before launch.
drop policy if exists "Public may submit enquiries" on public.enquiries;
create policy "Public may submit enquiries"
  on public.enquiries for insert to anon, authenticated
  with check (kind in ('contact', 'party', 'newsletter') and jsonb_typeof(details) = 'object');

-- Management policy baseline: only authenticated users can view enquiries.
-- Configure Supabase Auth allow-list / staff role checks before using in production.
drop policy if exists "Authenticated staff may view enquiries" on public.enquiries;
create policy "Authenticated staff may view enquiries"
  on public.enquiries for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'manager');

-- Plan My Visit booking enquiries are stored separately from general contact enquiries.
-- The customer request is always pending until a manager changes its status.
create table if not exists public.visit_plans (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  visit_date date,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  arcade_guests integer not null default 0 check (arcade_guests between 0 and 100),
  soft_play_children integer not null default 0 check (soft_play_children between 0 and 100),
  activities jsonb not null default '[]'::jsonb,
  games_and_play jsonb not null default '{}'::jsonb,
  restaurant_items jsonb not null default '[]'::jsonb,
  customer_note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'needs_info', 'confirmed', 'declined')),
  manager_note text not null default '',
  management_email_status text not null default 'not_configured' check (management_email_status in ('not_configured', 'sent', 'failed')),
  customer_email_status text not null default 'not_configured' check (customer_email_status in ('not_configured', 'sent', 'failed')),
);

alter table public.visit_plans enable row level security;
revoke all on public.visit_plans from anon, authenticated;
grant select on public.visit_plans to authenticated;
grant update (status, manager_note, updated_at) on public.visit_plans to authenticated;

drop policy if exists "Managers may view visit plans" on public.visit_plans;
create policy "Managers may view visit plans"
  on public.visit_plans for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'manager');

drop policy if exists "Managers may update visit plan status" on public.visit_plans;
create policy "Managers may update visit plan status"
  on public.visit_plans for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'manager')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'manager');

-- Content can be managed in separate protected tables after management approves
-- the final fields and assigns staff identities. Do not grant public write access.
