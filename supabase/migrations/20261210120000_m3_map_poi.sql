-- =====================================================================
-- M3 — Sites, plan, stands, zones et offre locale (bloc C)
-- DÉPENDANCE : la table public.fairs (bloc A) doit exister avant cette migration.
-- Hypothèses à valider avec A :
--   fairs(id uuid pk, published boolean, ...)
--   fair_organizers(fair_id uuid, user_id uuid)  -- ou équivalent via organisations
-- Seule la fonction is_fair_organizer() dépend de ces hypothèses : à ajuster en un seul endroit.
-- À la création d'une foire, l'API copie les catégories du modèle choisi
-- (packages/shared/src/templates.ts) dans fair_categories.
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

-- ---------- Sites : une foire peut se tenir sur plusieurs lieux (ex. Vezzani + forêt de Padula) ----------
create table public.fair_sites (
  id         uuid primary key default gen_random_uuid(),
  fair_id    uuid not null references public.fairs(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  zoom       smallint not null default 17 check (zoom between 10 and 20),
  position   smallint not null default 0,
  created_at timestamptz not null default now()
);
create index fair_sites_fair_idx on public.fair_sites(fair_id);

-- ---------- Catégories de stands, paramétrables par foire ----------
create table public.fair_categories (
  fair_id  uuid not null references public.fairs(id) on delete cascade,
  key      text not null check (key ~ '^[a-z0-9-]{2,40}$'),
  labels   jsonb not null check (labels ? 'fr' and labels ? 'en'), -- {"fr":..,"en":..,"co":..}
  color    text not null check (color ~* '^#[0-9a-f]{6}$'),
  icon     text not null,
  position smallint not null default 0,
  primary key (fair_id, key)
);

-- ---------- Stands ----------
create table public.stands (
  id            uuid primary key default gen_random_uuid(),
  fair_id       uuid not null references public.fairs(id) on delete cascade,
  site_id       uuid not null references public.fair_sites(id) on delete cascade,
  slot          text check (char_length(slot) <= 20),          -- emplacement(s) du plan papier : "35", "60/61/62"
  name          text not null check (char_length(name) between 1 and 120),
  category      text not null,
  lat           double precision not null check (lat between -90 and 90),
  lng           double precision not null check (lng between -180 and 180),
  exhibitor     text check (char_length(exhibitor) <= 120),
  description   text check (char_length(description) <= 1000),
  linear_meters numeric(5,1) check (linear_meters > 0 and linear_meters <= 100),
  electricity   text not null default 'none' check (electricity in ('none','220v','380v')),
  power_w       integer check (power_w > 0 and power_w <= 100000),
  barnum        text not null default 'none' check (barnum in ('none','own','needed')),
  demonstration text check (char_length(demonstration) <= 300),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  foreign key (fair_id, category) references public.fair_categories(fair_id, key) on update cascade
);
create index stands_fair_idx on public.stands(fair_id);
create index stands_site_idx on public.stands(site_id);

-- ---------- Zones ----------
-- shape : {"kind":"circle","lat":..,"lng":..,"radiusM":..} ou {"kind":"rect","south":..,"west":..,"north":..,"east":..}
create table public.zones (
  id         uuid primary key default gen_random_uuid(),
  fair_id    uuid not null references public.fairs(id) on delete cascade,
  site_id    uuid not null references public.fair_sites(id) on delete cascade,
  type       text not null check (type in ('cuisine','bar','concerts','accueil','parking','securite','secours','toilettes','installation')),
  label      text check (char_length(label) <= 120),
  shape      jsonb not null check (shape->>'kind' in ('circle','rect')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index zones_fair_idx on public.zones(fair_id);

-- ---------- Photo du plan papier calée sur la carte (3 coins : gère la rotation) ----------
create table public.plan_overlays (
  id          uuid primary key default gen_random_uuid(),
  fair_id     uuid not null references public.fairs(id) on delete cascade,
  site_id     uuid not null references public.fair_sites(id) on delete cascade,
  image_path  text not null,                 -- chemin dans le bucket "plans" : {fair_id}/{fichier}
  top_left    jsonb not null,                -- {"lat":..,"lng":..}
  top_right   jsonb not null,
  bottom_left jsonb not null,
  opacity     real not null default 0.6 check (opacity between 0 and 1),
  created_at  timestamptz not null default now()
);
create index plan_overlays_fair_idx on public.plan_overlays(fair_id);

-- ---------- Points d'intérêt (offre locale) ----------
-- fair_id null = POI régional issu de l'open data (partagé entre foires)
-- fair_id renseigné = fiche saisie par l'organisateur (producteur, partenaire, sponsor)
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
  partner     boolean not null default false, -- sponsor / partenaire mis en avant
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
alter table public.fair_sites      enable row level security;
alter table public.fair_categories enable row level security;
alter table public.stands          enable row level security;
alter table public.zones           enable row level security;
alter table public.plan_overlays   enable row level security;
alter table public.poi             enable row level security;
alter table public.api_cache       enable row level security; -- aucune policy : inaccessible aux clients

-- Lecture : tout le monde pour une foire publiée, l'organisateur toujours.
-- Écriture : uniquement l'organisateur de la foire.
do $$
declare t text;
begin
  foreach t in array array['fair_sites','fair_categories','stands','zones','plan_overlays'] loop
    execute format($f$create policy %1$s_read on public.%1$s for select
      using (public.is_fair_public(fair_id) or public.is_fair_organizer(fair_id))$f$, t);
    execute format($f$create policy %1$s_write on public.%1$s for all
      using (public.is_fair_organizer(fair_id)) with check (public.is_fair_organizer(fair_id))$f$, t);
  end loop;
end $$;

create policy poi_read on public.poi for select
  using (fair_id is null or public.is_fair_public(fair_id) or public.is_fair_organizer(fair_id));
-- L'organisateur ne crée que des fiches manuelles de sa foire ; l'open data est importé côté serveur.
create policy poi_write on public.poi for all
  using (fair_id is not null and public.is_fair_organizer(fair_id))
  with check (fair_id is not null and source = 'manual' and public.is_fair_organizer(fair_id));

-- ---------- Stockage des photos de plans : lecture publique, écriture par l'organisateur ----------
insert into storage.buckets (id, name, public) values ('plans', 'plans', true) on conflict (id) do nothing;

create policy plans_write on storage.objects for all to authenticated
  using (bucket_id = 'plans' and public.is_fair_organizer(((storage.foldername(name))[1])::uuid))
  with check (bucket_id = 'plans' and public.is_fair_organizer(((storage.foldername(name))[1])::uuid));

-- Temps réel : le plan se met à jour en direct chez les visiteurs.
alter publication supabase_realtime add table public.stands, public.zones, public.plan_overlays;
