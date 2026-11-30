-- Mise à jour du 30/11/2026 : réservations (voiture Avis, Craigellachie, Glenesk, Atholl) et billets d'avion achetés.
-- À exécuter une fois dans Supabase : SQL Editor > New query > coller > Run.

-- Billets d'avion achetés
update items set status = 'termine', done_at = now(), updated_at = now()
where kind = 'tache' and title like 'Achat des billets d%avion%' and status <> 'termine';

-- Voiture : Avis, BMW Série 3 Touring
update items set
  summary = 'Agence Avis à l’aéroport · BMW Série 3 Touring',
  phone = '+44 344 544 9064',
  details = 'BMW 3 Series Estate (ou similaire). Deux conducteurs déclarés. Carte de crédit au nom du conducteur principal.',
  booking_ref = '724 163 761',
  price_amount = 486.11, price_currency = '€', price_note = 'Location 5 jours',
  private_note = 'Dépôt de garantie : 300 £.',
  updated_at = now()
where kind = 'activite' and title = 'Récupération de la voiture de location';

update items set summary = 'Agence Avis, aéroport d’Édimbourg', phone = '+44 344 544 9064', updated_at = now()
where kind = 'activite' and title = 'Plein et restitution de la voiture';

update items set booking_ref = '724 163 761', price_amount = 486.11, price_currency = '€',
  price_note = 'Avis · BMW 3 Series Estate · dépôt de garantie 300 £', updated_at = now()
where kind = 'tache' and title like 'Réserver voiture%';

-- Atholl Palace
update items set
  details = 'Check-in de 15:30 à 23:00. Heure d’arrivée demandée : 18:00–19:00.' || chr(10) || 'Check-out de 07:30 à 11:00.' || chr(10) || '2 chambres doubles, petits-déjeuners compris.' || chr(10) || 'E-mail : info@athollpalace.com',
  price_note = 'Environ 681 € (569,80 £) · pré-autorisation faite, paiement dans un second temps',
  updated_at = now()
where kind = 'activite' and title = 'Check-in à l’Atholl Palace';

update items set price_note = 'Pré-autorisation faite, paiement dans un second temps', updated_at = now()
where kind = 'tache' and title = 'Réserver Atholl Palace';

-- Craigellachie Hotel
update items set
  summary = 'Deux nuits · check-in à partir de 15:00',
  address = 'Victoria Street, Craigellachie AB38 9SR, Royaume-Uni',
  phone = '+44 1340 881204',
  details = 'Check-in à partir de 15:00, check-out jusqu’à 11:00.' || chr(10) || 'Chambre 1 : lit King-Size Supérieure. Chambre 2 : Double Standard. Petits-déjeuners compris.',
  booking_ref = '5329224648',
  private_note = 'Code confidentiel : 2373.',
  price_amount = 1605, price_currency = '€', price_note = 'Environ 1 605 € (1 343,50 £) · payé',
  updated_at = now()
where kind = 'activite' and title = 'Check-in au Craigellachie Hotel';

update items set summary = 'Jusqu’à 11:00', updated_at = now()
where kind = 'activite' and title = 'Check-out du Craigellachie Hotel';

update items set booking_ref = '5329224648', price_amount = 1605, price_currency = '€', price_note = '1 343,50 £ · payé', updated_at = now()
where kind = 'tache' and title = 'Réserver Craigellachie Hotel';

-- Glenesk Hotel
update items set
  summary = 'Une nuit · arrivée prévue 16:00–17:00',
  address = 'High Street, Edzell DD9 7TF, Royaume-Uni',
  details = 'Check-in à partir de 14:00. Heure d’arrivée demandée : 16:00–17:00.' || chr(10) || 'Check-out jusqu’à 11:00.' || chr(10) || '2 chambres doubles standard, petits-déjeuners compris.',
  price_note = 'Payé',
  updated_at = now()
where kind = 'activite' and title = 'Check-in au Glenesk Hotel';

update items set summary = 'Jusqu’à 11:00', updated_at = now()
where kind = 'activite' and title = 'Check-out du Glenesk Hotel';

update items set price_note = 'Payé', updated_at = now()
where kind = 'tache' and title = 'Réserver Glenesk Hotel';

-- Vérification : les lignes mises à jour aujourd'hui
select kind, title, status, booking_ref, price_amount, price_currency from items
where updated_at > now() - interval '5 minutes' order by kind, sort;
