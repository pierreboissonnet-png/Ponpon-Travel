-- Links each programme activity to its booking task (Préparatifs), so that booking a task
-- shows up on the programme: "Réservé" badge, booking status, price and booking number.
-- Run once in Supabase: SQL Editor > New query > paste > Run.

alter table items add column if not exists booking_item_id uuid references items(id) on delete set null;

update items a set booking_item_id = t.id, updated_at = now()
from (values
  ('Check-in à l’Atholl Palace',               'Réserver Atholl Palace%'),
  ('Check-in au Craigellachie Hotel',          'Réserver Craigellachie Hotel%'),
  ('Check-in au Glenesk Hotel',                'Réserver Glenesk Hotel%'),
  ('Dîner au Fern Cottage',                    'Réserver Fern Cottage%'),
  ('Distillerie Dalwhinnie',                   'Réserver Distillerie Dalwhinnie%'),
  ('Déjeuner au Craig Bar',                    'Réserver Craig Bar%'),
  ('Distillerie Cardhu',                       'Réserver Cardhu%'),
  ('Distillerie Aberlour',                     'Réserver Distillerie Aberlour%'),
  ('Dîner au Spey Inn',                        'Réserver Spey Inn%'),
  ('Taxi vers Glenfiddich',                    'Réserver trajet Craigellachie → Glenfiddich%'),
  ('Distillerie Glenfiddich',                  'Réserver distillerie Glenfiddich%'),
  ('Déjeuner au Sidings Café',                 'Réserver Sidings Café%'),
  ('Taxi vers The Macallan',                   'Réserver trajet Dufftown → Macallan%'),
  ('Macallan Mastery Experience',              'Réserver Macallan Mastery Experience%'),
  ('Taxi retour à l’hôtel',                    'Réserver trajet Macallan → Craigellachie%'),
  ('Distillerie GlenDronach',                  'Réserver distillerie GlenDronach%'),
  ('Déjeuner au Brae Café',                    'Réserver Brae Ca%'),
  ('Distillerie Fettercairn',                  'Réserver distillerie Fettercairn%'),
  ('Dîner au Fairways Brasserie',              'Réserver Fairways%'),
  ('Récupération de la voiture de location',   'Réserver voiture%'),
  ('Plein et restitution de la voiture',       'Réserver voiture%'),
  ('Dépose de la voiture au parking',          'Réserver parking CDG%'),
  ('Vol easyJet EZY3242 Paris → Édimbourg',    'Achat des billets d%avion%'),
  ('Vol easyJet EJU4692 Édimbourg → Paris',    'Achat des billets d%avion%')
) as m(activity, task_like)
join lateral (select id from items where kind = 'tache' and title ilike m.task_like order by sort limit 1) t on true
where a.kind = 'activite' and a.title = m.activity and a.booking_item_id is null;

-- Check: every activity with its booking (empty "reservation" = no link)
select a.day, a.start_time, a.title as activite, t.title as reservation, t.status
from items a left join items t on t.id = a.booking_item_id
where a.kind = 'activite' and (a.booking_item_id is not null or a.title ~ '^(Distillerie|Dîner|Déjeuner|Taxi|Check-in|Vol|Macallan)')
order by a.day, a.start_time;
