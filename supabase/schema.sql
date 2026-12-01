-- Écosse 2027 · trip tracker schema
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Every table has row level security ON and no policy: only the server
-- (service role key, never sent to the browser) can read or write.

create extension if not exists pgcrypto;

-- People who can sign in. code_hash = HMAC-SHA256(AUTH_SECRET, personal code).
create table if not exists members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null check (role in ('superadmin', 'admin', 'guest')),
  code_hash text not null unique,
  created_at timestamptz not null default now()
);

-- Programme activities and preparation tasks share one table.
create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('activite', 'tache')),
  category text not null default 'Autre',
  title text not null,
  summary text,
  details text,
  -- programme
  day date,
  start_time time,
  end_time time,
  location text,
  address text,
  phone text,
  link text,
  -- preparation
  due_date date,
  due_time time,
  due_note text,
  need_date date,
  remind_offsets int[] not null default '{}',   -- days before the deadline
  reminders_sent int[] not null default '{}',
  -- state
  status text not null default 'a_faire' check (status in ('a_faire', 'en_cours', 'termine')),
  done_at timestamptz,
  done_by uuid references members(id) on delete set null,
  -- admins only
  price_amount numeric(10, 2),
  price_currency text default '€',
  price_note text,
  booking_ref text,
  private_note text,
  guest_visible boolean not null default true,
  sort int not null default 0,
  booking_item_id uuid references items(id) on delete set null,  -- activity → its booking task
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists items_day_idx on items (day, start_time);
create index if not exists items_due_idx on items (due_date);

-- Chats with the organisers. urgency: 1 = urgent (every 2 min), 2 = important (hourly), 3 = info (once)
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references members(id) on delete cascade,
  subject text not null,
  urgency int not null check (urgency in (1, 2, 3)),
  status text not null default 'ouvert' check (status in ('ouvert', 'pris_en_compte', 'clos')),
  acked_by uuid references members(id) on delete set null,
  acked_at timestamptz,
  last_alert_at timestamptz,
  alert_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  author_id uuid references members(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists messages_conv_idx on messages (conversation_id, created_at);

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references members(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create table if not exists login_attempts (
  id bigint generated always as identity primary key,
  ip text not null,
  at timestamptz not null default now()
);
create index if not exists login_attempts_idx on login_attempts (ip, at);

alter table members enable row level security;
alter table items enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table push_subscriptions enable row level security;
alter table login_attempts enable row level security;

-- ---------- bug reports ----------
create table if not exists bug_reports (
  id uuid primary key default gen_random_uuid(),
  no bigint generated always as identity unique,           -- number to quote ("signalement n°12")
  member_id uuid references members(id) on delete set null,
  pseudo text not null default '',
  text text not null check (char_length(text) between 3 and 2000),
  ctx jsonb not null default '{}'::jsonb,
  img text check (img is null or length(img) < 900000),
  has_img boolean generated always as (img is not null) stored,
  status text not null default 'new' check (status in ('new', 'doing', 'done', 'wontfix')),
  note text,
  analysis text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists bug_reports_member_idx on bug_reports (member_id, created_at);

create table if not exists bug_comments (
  id uuid primary key default gen_random_uuid(),
  bug_id uuid not null references bug_reports(id) on delete cascade,
  member_id uuid references members(id) on delete set null,
  pseudo text not null default '',
  text text not null check (char_length(text) between 1 and 2000),
  img text check (img is null or length(img) < 900000),
  from_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists bug_comments_bug_idx on bug_comments (bug_id, created_at);

-- Service access for Claude (route /api/bugs-api): can be switched off by an admin
create table if not exists app_config (key text primary key, value jsonb not null default '{}'::jsonb);
insert into app_config (key, value) values ('bugapi', '{"off": false, "n": 0}') on conflict do nothing;

alter table bug_reports enable row level security;
alter table bug_comments enable row level security;
alter table app_config enable row level security;
grant all on bug_reports, bug_comments, app_config to service_role;
grant all on all sequences in schema public to service_role;

-- ---------- budget ----------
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
  payment_status text not null default 'a_payer' check (payment_status in ('a_payer', 'partiel', 'paye')),
  paid_amount numeric(10, 2),                      -- € already paid when partial
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table budget_lines enable row level security;
grant all on budget_lines to service_role;

-- £ → € rate used for bookings priced in pounds
insert into app_config (key, value) values ('gbp_eur', '{"rate": 1.195}') on conflict do nothing;


-- Newer Supabase projects no longer grant table access automatically:
-- give it to the server role only (anon / authenticated get nothing).
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
