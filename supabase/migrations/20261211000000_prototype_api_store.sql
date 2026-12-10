-- =====================================================================
-- Stockage du prototype FiereLink (API Express).
-- Tables lues et écrites UNIQUEMENT par l'API avec la clé service_role :
-- RLS activé sans aucune policy => aucun accès avec la clé publique (anon).
-- Identifiants de foire en texte (« festa », « festa-legnu-demo »…) : ces tables ne dépendent
-- pas de public.fairs (module M1, pas encore écrit) ; les migrations M2/M3 précédentes restent la cible.
-- =====================================================================

-- ---------- Comptes (admin, artisan) et sessions ----------
create table if not exists public.app_accounts (
  id            uuid primary key,
  email         text not null unique check (email = lower(email)),
  role          text not null check (role in ('admin', 'artisan')),
  status        text not null check (status in ('pending', 'active', 'suspended')),
  name          text not null,
  business      text,
  craft         text,
  town          text,
  phone         text,
  password_hash text not null,
  created_at    timestamptz not null default now()
);

create table if not exists public.app_sessions (
  token_hash text primary key,               -- empreinte SHA-256 du jeton, jamais le jeton
  account_id uuid not null references public.app_accounts(id) on delete cascade,
  expires_at timestamptz not null
);
create index if not exists app_sessions_account_idx on public.app_sessions(account_id);

-- ---------- Formulaires admin -> artisans ----------
create table if not exists public.artisan_forms (
  id            uuid primary key,
  title         text not null,
  message       text not null default '',
  fields        jsonb not null,
  recipient_ids uuid[] not null,
  created_at    timestamptz not null default now()
);

create table if not exists public.artisan_form_responses (
  form_id      uuid not null references public.artisan_forms(id) on delete cascade,
  artisan_id   uuid not null references public.app_accounts(id) on delete cascade,
  answers      jsonb not null,
  submitted_at timestamptz not null default now(),
  primary key (form_id, artisan_id)
);

-- ---------- Inscriptions bénévoles ----------
create table if not exists public.volunteer_registrations (
  id             uuid primary key,
  fair_id        text not null,
  last_name      text not null,
  first_name     text not null,
  age            int  not null check (age between 18 and 99),
  phone          text not null,
  availabilities jsonb not null,
  created_at     timestamptz not null default now()
);
create index if not exists volunteer_registrations_fair_idx on public.volunteer_registrations(fair_id, created_at desc);

-- ---------- Plan de la foire (stands, zones, photo du plan, programme) ----------
-- Une ligne par foire : ce que l'organisateur a modifié, partagé avec tous les visiteurs.
create table if not exists public.fair_plans (
  fair_key   text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_accounts            enable row level security;
alter table public.app_sessions            enable row level security;
alter table public.artisan_forms           enable row level security;
alter table public.artisan_form_responses  enable row level security;
alter table public.volunteer_registrations enable row level security;
alter table public.fair_plans              enable row level security;

-- Droits explicites : les projets Supabase récents n'accordent plus rien par défaut aux tables
-- créées dans le SQL Editor (sinon « permission denied for table … »). Seule l'API (service_role) y accède.
grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.app_accounts, public.app_sessions, public.artisan_forms,
  public.artisan_form_responses, public.volunteer_registrations, public.fair_plans
  to service_role;
revoke all on
  public.app_accounts, public.app_sessions, public.artisan_forms,
  public.artisan_form_responses, public.volunteer_registrations, public.fair_plans
  from anon, authenticated;
