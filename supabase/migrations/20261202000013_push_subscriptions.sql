-- One row per device a resident has turned on notifications for. A
-- resident can have more than one (phone + another device), so this is
-- keyed by the endpoint URL the browser gives us, not just profile_id.
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth_key text not null,
  created_at timestamptz not null default now()
);

alter table public.push_subscriptions enable row level security;

create policy "residents manage their own push subscriptions"
  on public.push_subscriptions
  for all
  to public
  using (profile_id = auth.uid())
  with check (profile_id = auth.uid());
