-- Budget: planned lines (original budget) compared with real costs.
-- For an existing project: SQL Editor > New query > paste this file > Run, once.

create table if not exists budget_lines (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'Autre',
  label text not null,
  unit_price numeric(10, 2),
  qty numeric(10, 2),
  unit text,
  planned numeric(10, 2) not null default 0,       -- original budget, in €
  actual numeric(10, 2),                           -- real cost typed by hand, in € (wins over the linked item)
  comment text,
  item_id uuid references items(id) on delete set null,  -- linked booking: its price counts once it is "Terminé"
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table budget_lines enable row level security;
grant all on budget_lines to service_role;

-- Settings table (also created by bugs.sql; harmless if it already exists)
create table if not exists app_config (key text primary key, value jsonb not null default '{}'::jsonb);
alter table app_config enable row level security;
grant all on app_config to service_role;

-- £ → € rate used for bookings priced in pounds
insert into app_config (key, value) values ('gbp_eur', '{"rate": 1.195}') on conflict do nothing;

-- The flight price in the app was an estimate, not the amount paid
update items set price_amount = null, price_note = 'Montant payé à renseigner'
where kind = 'tache' and title like 'Achat des billets d%avion%' and price_amount = 624;

-- Original budget (November 2026, high end of prices), linked to the matching bookings
insert into budget_lines (category, label, unit_price, qty, unit, planned, comment, item_id, sort)
select v.category, v.label, v.unit_price, v.qty, v.unit, v.planned, v.comment,
       (select id from items where kind = 'tache' and title like v.item_like order by sort limit 1), v.sort
from (values
  ('Transport', 'Vols easyJet A/R CDG ↔ Édimbourg', 146, 4, 'pers.', 949, 'Comprenant 2 valises A/R', 'Achat des billets d%avion%', 1),
  ('Transport', 'ETA Royaume-Uni', 24.22, 4, 'pers.', 96.88, 'À ajuster selon le taux de change', 'ETA pour chacun', 2),
  ('Transport', 'Location voiture automatique, 5 jours + assurance', 401.73, 1, 'forfait', 401.73, null, 'Réserver voiture%', 3),
  ('Transport', 'Carburant (~600 km)', 100, 1, 'forfait', 100, 'Estimatif', null, 4),
  ('Transport', 'Taxi Craigellachie → Glenfiddich', 47.85, 1, 'forfait', 47.85, null, 'Réserver trajet Craigellachie → Glenfiddich%', 5),
  ('Transport', 'Taxi Craigellachie → Macallan', 41.87, 1, 'forfait', 41.87, null, 'Réserver trajet Dufftown → Macallan%', 6),
  ('Transport', 'Taxi Macallan → Craigellachie', 17.94, 1, 'forfait', 17.94, null, 'Réserver trajet Macallan → Craigellachie%', 7),
  ('Transport', 'Parking Paris-CDG', null, null, null, 0, 'Absent du budget initial', 'Réserver parking CDG%', 8),
  ('Hébergement', 'Atholl Palace', 342, 2, 'chambres', 684, 'Petits-déjeuners compris', 'Réserver Atholl Palace%', 10),
  ('Hébergement', 'Craigellachie Hotel', 631, 2, 'chambres', 1262, 'Réduction Genius · petits-déjeuners compris', 'Réserver Craigellachie Hotel%', 11),
  ('Hébergement', 'Glenesk Hotel', 254, 2, 'chambres', 508, 'Réduction Genius · petits-déjeuners compris', 'Réserver Glenesk Hotel%', 12),
  ('Distilleries & dégustations', 'Distillerie Dalwhinnie', 67, 1, 'forfait', 67, 'À confirmer', 'Réserver Distillerie Dalwhinnie%', 20),
  ('Distilleries & dégustations', 'Cardhu (remplace Speyside Cooperage)', 21.5, 4, 'pers.', 86, 'Budget prévu pour la Speyside Cooperage', 'Réserver Cardhu%', 21),
  ('Distilleries & dégustations', 'Aberlour', 47.5, 4, 'pers.', 190, 'À confirmer', 'Réserver Distillerie Aberlour%', 22),
  ('Distilleries & dégustations', 'Glenfiddich', 35.75, 4, 'pers.', 143, null, 'Réserver distillerie Glenfiddich%', 23),
  ('Distilleries & dégustations', 'GlenDronach', 29.75, 4, 'pers.', 119, 'À confirmer', 'Réserver distillerie GlenDronach%', 24),
  ('Distilleries & dégustations', 'Fettercairn', 71.77, 4, 'pers.', 287.08, 'À confirmer', 'Réserver distillerie Fettercairn%', 25),
  ('Distilleries & dégustations', 'Macallan Mastery Experience', 299, 4, 'pers.', 1196, null, 'Réserver Macallan Mastery Experience%', 26)
) as v(category, label, unit_price, qty, unit, planned, comment, item_like, sort)
where not exists (select 1 from budget_lines);
