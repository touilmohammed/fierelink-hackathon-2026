-- =====================================================================
-- Foires créées par l'organisateur (POST /api/fairs).
-- Même régime que les autres tables du prototype : lues et écrites UNIQUEMENT par l'API
-- avec la clé service_role ; RLS activé sans policy => aucun accès avec la clé publique.
-- Le plan de chaque foire (stands, zones, programme) va dans public.fair_plans sous la même clé.
-- =====================================================================

create table if not exists public.app_fairs (
  key         text primary key check (key ~ '^[a-z0-9-]{3,60}$'),
  name        text not null check (char_length(name) between 2 and 80),
  start_date  date not null,
  end_date    date not null check (end_date >= start_date),
  place       text not null check (char_length(place) between 2 and 80),
  description text not null default '' check (char_length(description) <= 280),
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  created_at  timestamptz not null default now()
);

alter table public.app_fairs enable row level security;

grant select, insert, update, delete on public.app_fairs to service_role;
revoke all on public.app_fairs from anon, authenticated;
