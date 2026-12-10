-- =====================================================================
-- M3 — Carte des stands, zones et offre locale (bloc C)
-- DÉPENDANCE : la table public.fairs (bloc A) doit exister avant cette migration.
-- Hypothèses à valider avec A :
--   fairs(id uuid pk, published boolean, ...)
--   fair_organizers(fair_id uuid, user_id uuid)  -- ou équivalent via organisations
-- Seule la fonction is_fair_organizer() dépend de ces hypothèses : à ajuster en un seul endroit.
-- =====================================================================

create or replace function public.is_fair_organizer(p_fair_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.fair_organizers fo
    where fo.fair_id = p_fair_id and fo.user_id = auth.uid()
  );
$$;

create or replace function public.is_fair_public(p_fair_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select published from public.fairs where id = p_fair_id), false);
$$;

-- ---------- Stands ----------
create table public.stands (
  id          uuid primary key default gen_random_uuid(),
  fair_id     uuid not null references public.fairs(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 120),
  category    text not null check (category in ('produits','restauration','animation','services')),
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  exhibitor   text check (char_length(exhibitor) <= 120),
  description text check (char_length(description) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index stands_fair_idx on public.stands(fair_id);

-- ---------- Zones ----------
-- shape : {"kind":"circle","lat":..,"lng":..,"radiusM":..} ou {"kind":"rect","south":..,"west":..,"north":..,"east":..}
create table public.zones (
  id         uuid primary key default gen_random_uuid(),
  fair_id    uuid not null references public.fairs(id) on delete cascade,
  type       text not null check (type in ('cuisine','bar','concerts','accueil','parking','securite','secours','toilettes')),
  label      text check (char_length(label) <= 120),
  shape      jsonb not null check (shape->>'kind' in ('circle','rect')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index zones_fair_idx on public.zones(fair_id);

-- ---------- Points d'intérêt (offre locale) ----------
-- fair_id null = POI régional issu de l'open data (partagé entre foires)
-- fair_id renseigné = fiche saisie par l'organisateur (producteur, partenaire)
create table public.poi (
  id          uuid primary key default gen_random_uuid(),
  fair_id     uuid references public.fairs(id) on delete cascade,
  source      text not null check (source in ('manual','datatourisme','datacorsica','osm')),
  external_id text,
  category    text not null check (category in ('hebergement','restauration','activite','producteur','service')),
  name        text not null check (char_length(name) between 1 and 200),
  lat         double precision not null,
  lng         double precision not null,
  address     text,
  phone       text,
  website     text,
  raw         jsonb,
  updated_at  timestamptz not null default now(),
  unique (source, external_id)
);
create index poi_fair_idx on public.poi(fair_id);
create index poi_latlng_idx on public.poi(lat, lng);

-- ---------- Cache des APIs externes (écrit uniquement par l'API avec la clé service) ----------
create table public.api_cache (
  key        text primary key,
  payload    jsonb not null,
  expires_at timestamptz not null
);

-- ---------- Sécurité (RLS) ----------
alter table public.stands    enable row level security;
alter table public.zones     enable row level security;
alter table public.poi       enable row level security;
alter table public.api_cache enable row level security; -- aucune policy : inaccessible aux clients

-- Lecture : tout le monde pour une foire publiée, l'organisateur toujours.
create policy stands_read on public.stands for select
  using (public.is_fair_public(fair_id) or public.is_fair_organizer(fair_id));
create policy zones_read on public.zones for select
  using (public.is_fair_public(fair_id) or public.is_fair_organizer(fair_id));
create policy poi_read on public.poi for select
  using (fair_id is null or public.is_fair_public(fair_id) or public.is_fair_organizer(fair_id));

-- Écriture : uniquement l'organisateur de la foire.
create policy stands_write on public.stands for all
  using (public.is_fair_organizer(fair_id)) with check (public.is_fair_organizer(fair_id));
create policy zones_write on public.zones for all
  using (public.is_fair_organizer(fair_id)) with check (public.is_fair_organizer(fair_id));
-- POI : l'organisateur ne crée que des fiches manuelles de sa foire ; l'open data est importé côté serveur.
create policy poi_write on public.poi for all
  using (fair_id is not null and public.is_fair_organizer(fair_id))
  with check (fair_id is not null and source = 'manual' and public.is_fair_organizer(fair_id));

-- Temps réel : le plan se met à jour en direct chez les visiteurs.
alter publication supabase_realtime add table public.stands, public.zones;
