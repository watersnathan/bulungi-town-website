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

-- Content can be managed in separate protected tables after management approves
-- the final fields and assigns staff identities. Do not grant public write access.
