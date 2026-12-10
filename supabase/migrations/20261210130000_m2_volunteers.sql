-- =====================================================================
-- M2 — Parcours Bénévoles & Affectations (Bloc B)
-- DÉPENDANCE : les tables public.fairs et public.shifts (bloc M1) sont en cours
-- de création. Les clés étrangères vers M1 sont annotées en commentaire pour
-- permettre l'application autonome de cette migration avant le merge de M1.
-- =====================================================================

-- ---------- Profils bénévoles ----------
create table public.volunteer_profiles (
  id             uuid primary key default gen_random_uuid(),
  fair_id        uuid not null, -- references public.fairs(id) on delete cascade
  last_name      text not null check (char_length(trim(last_name)) between 2 and 80),
  first_name     text not null check (char_length(trim(first_name)) between 2 and 80),
  -- Pour appeler le bénévole ou l'ajouter au groupe WhatsApp de dispatch (organisateur seulement).
  phone          text not null check (char_length(trim(phone)) between 8 and 25),
  age            int not null check (age between 18 and 99),
  skills         text[] not null default '{}',
  availabilities jsonb not null default '[]'::jsonb,
  interests      text[] not null default '{}',
  languages      text[] not null default '{fr}',
  access_token   uuid unique not null default gen_random_uuid(),
  created_at     timestamptz not null default now()
);

create index volunteer_profiles_fair_idx on public.volunteer_profiles(fair_id);
create index volunteer_profiles_token_idx on public.volunteer_profiles(access_token);

-- ---------- Affectations de mission ----------
create table public.volunteer_assignments (
  id           uuid primary key default gen_random_uuid(),
  fair_id      uuid not null, -- references public.fairs(id) on delete cascade
  volunteer_id uuid not null references public.volunteer_profiles(id) on delete cascade,
  shift_id     uuid not null, -- references public.shifts(id) on delete cascade
  status       text not null default 'accepted' check (status in ('accepted', 'reassigned', 'cancelled')),
  match_score  int not null check (match_score between 0 and 100),
  match_reason text not null,
  created_at   timestamptz not null default now()
);

create index volunteer_assignments_fair_idx on public.volunteer_assignments(fair_id);
create index volunteer_assignments_volunteer_idx on public.volunteer_assignments(volunteer_id);
create index volunteer_assignments_shift_idx on public.volunteer_assignments(shift_id);

-- ---------- Sécurité (RLS) ----------
alter table public.volunteer_profiles enable row level security;
alter table public.volunteer_assignments enable row level security;

-- L'accès public sans authentification passe par l'API Express (clé service)
-- via access_token unique ; les organisateurs authentifiés pourront lire/gérer
-- leurs bénévoles une fois is_fair_organizer() (M1/M3) en place.
-- create policy volunteer_profiles_organizer on public.volunteer_profiles for all
--   using (public.is_fair_organizer(fair_id))
--   with check (public.is_fair_organizer(fair_id));
-- create policy volunteer_assignments_organizer on public.volunteer_assignments for all
--   using (public.is_fair_organizer(fair_id))
--   with check (public.is_fair_organizer(fair_id));
