-- =====================================================================
-- M2 — Inscription Bénévoles (Bloc B)
-- Les bénévoles s'inscrivent avec leur nom, prénom, âge (majeurs >= 18),
-- numéro de téléphone et disponibilités afin que les organisateurs les
-- contactent et les ajoutent au groupe WhatsApp de dispatch.
-- =====================================================================

create table public.volunteer_profiles (
  id             uuid primary key default gen_random_uuid(),
  fair_id        uuid not null, -- references public.fairs(id) on delete cascade
  last_name      text not null check (char_length(trim(last_name)) between 2 and 80),
  first_name     text not null check (char_length(trim(first_name)) between 2 and 80),
  age            int not null check (age between 18 and 99),
  phone          text not null check (char_length(trim(phone)) between 8 and 25),
  availabilities jsonb not null default '[]'::jsonb,
  created_at     timestamptz not null default now()
);

create index volunteer_profiles_fair_idx on public.volunteer_profiles(fair_id);

-- ---------- Sécurité (RLS) ----------
alter table public.volunteer_profiles enable row level security;

-- L'inscription publique passe par l'API Express (clé service).
-- Les organisateurs authentifiés pourront consulter les inscrits de leur foire
-- une fois is_fair_organizer() (M1/M3) en place.
-- create policy volunteer_profiles_organizer on public.volunteer_profiles for select
--   using (public.is_fair_organizer(fair_id));
