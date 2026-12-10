-- M3 : site en forêt (rappels risque incendie dans les alertes organisateur).
alter table public.fair_sites add column if not exists forest boolean not null default false;
