-- Payment tracking on budget lines: à payer / paiement partiel / paiement réalisé.
-- For an existing project: SQL Editor > New query > paste this file > Run, once (after budget.sql).
alter table budget_lines add column if not exists payment_status text not null default 'a_payer'
  check (payment_status in ('a_payer', 'partiel', 'paye'));
alter table budget_lines add column if not exists paid_amount numeric(10, 2);   -- € already paid when partial

-- What the reservations sheet says today
update budget_lines set payment_status = 'paye' where label in ('Craigellachie Hotel', 'Glenesk Hotel') and payment_status = 'a_payer';
