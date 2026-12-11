alter table public.app_accounts
  drop constraint app_accounts_status_check,
  add constraint app_accounts_status_check check (status in ('pending', 'active', 'suspended', 'rejected')),
  add column decided_at timestamptz,
  add column decided_by uuid references public.app_accounts(id) on delete set null;

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.app_accounts(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  lang text not null check (lang in ('fr', 'co', 'en', 'it')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index push_subscriptions_account_idx on public.push_subscriptions(account_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to service_role;
