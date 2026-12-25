-- ════════════════════════════════════════════════════════════════════════
-- Filuza · 1/4 · Šema baze
-- Tabele: profiles, user_settings, categories, transactions, budgets,
--         recurring_transactions
-- Novac je uvijek NUMERIC(12,2) – nikad float.
-- ════════════════════════════════════════════════════════════════════════

-- ─── Tipovi ──────────────────────────────────────────────────────────────
create type public.tx_type as enum ('income', 'expense');
create type public.currency_code as enum ('BAM', 'EUR', 'RSD', 'HRK');
create type public.theme_mode as enum ('light', 'dark', 'system');
create type public.recurring_frequency as enum ('monthly');

-- ─── updated_at ──────────────────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ─── profiles ────────────────────────────────────────────────────────────
-- Jedan red po korisniku (id = auth.users.id). Email ostaje u auth.users.
create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '' check (char_length(full_name) <= 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ─── user_settings ───────────────────────────────────────────────────────
create table public.user_settings (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  currency    public.currency_code not null default 'BAM',
  locale      text not null default 'bs' check (locale in ('bs', 'en')),
  theme       public.theme_mode not null default 'light',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

-- ─── categories ──────────────────────────────────────────────────────────
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  name        text not null check (char_length(btrim(name)) between 1 and 40),
  type        public.tx_type not null,
  icon        text not null default 'circle-ellipsis' check (icon ~ '^[a-z0-9-]{1,40}$'),
  color       text not null default '#94A3B8' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  is_default  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Cilj složenih stranih ključeva: transakcija/budžet/ponavljanje smije
  -- pokazivati samo na kategoriju ISTOG korisnika i ISTOG tipa.
  constraint categories_id_user_type_key unique (id, user_id, type),
  constraint categories_id_user_key unique (id, user_id)
);

create unique index categories_user_type_name_key
  on public.categories (user_id, type, lower(btrim(name)));

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ─── recurring_transactions ──────────────────────────────────────────────
create table public.recurring_transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  category_id   uuid not null,
  type          public.tx_type not null,
  title         text not null check (char_length(btrim(title)) between 1 and 80),
  amount        numeric(12, 2) not null check (amount > 0),
  note          text check (note is null or char_length(note) <= 500),
  frequency     public.recurring_frequency not null default 'monthly',
  day_of_month  smallint not null check (day_of_month between 1 and 31),
  start_date    date not null,
  end_date      date check (end_date is null or end_date >= start_date),
  -- Datum sljedećeg dospijeća; računa ga baza (okidač), ne klijent.
  next_run      date not null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint recurring_id_user_key unique (id, user_id),
  constraint recurring_category_fk
    foreign key (category_id, user_id, type)
    references public.categories (id, user_id, type)
    on delete restrict
);

create index recurring_user_idx on public.recurring_transactions (user_id);
create index recurring_due_idx on public.recurring_transactions (user_id, next_run) where is_active;
create index recurring_category_idx on public.recurring_transactions (category_id);

create trigger recurring_set_updated_at
  before update on public.recurring_transactions
  for each row execute function public.set_updated_at();

-- ─── transactions ────────────────────────────────────────────────────────
create table public.transactions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users (id) on delete cascade,
  category_id   uuid not null,
  type          public.tx_type not null,
  title         text not null check (char_length(btrim(title)) between 1 and 80),
  amount        numeric(12, 2) not null check (amount > 0),
  occurred_on   date not null,
  note          text check (note is null or char_length(note) <= 500),
  recurring_id  uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- RESTRICT: brisanje kategorije nikad ne briše transakcije (vidi delete_category).
  constraint transactions_category_fk
    foreign key (category_id, user_id, type)
    references public.categories (id, user_id, type)
    on delete restrict,
  constraint transactions_recurring_fk
    foreign key (recurring_id, user_id)
    references public.recurring_transactions (id, user_id)
    on delete set null (recurring_id)
);

create index transactions_user_date_idx on public.transactions (user_id, occurred_on desc, created_at desc);
create index transactions_user_type_date_idx on public.transactions (user_id, type, occurred_on);
create index transactions_category_idx on public.transactions (category_id);
-- Jedno dospijeće ponavljajuće stavke = najviše jedna transakcija (bez duplikata).
create unique index transactions_recurring_occurrence_key
  on public.transactions (recurring_id, occurred_on)
  where recurring_id is not null;

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- ─── budgets ─────────────────────────────────────────────────────────────
-- Mjesečni budžet koji vrijedi svaki mjesec.
-- category_id = NULL → ukupni mjesečni budžet; inače budžet kategorije rashoda.
create table public.budgets (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  category_id    uuid,
  category_type  public.tx_type not null default 'expense' check (category_type = 'expense'),
  amount         numeric(12, 2) not null check (amount > 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint budgets_category_fk
    foreign key (category_id, user_id, category_type)
    references public.categories (id, user_id, type)
    on delete cascade,
  constraint budgets_user_category_key unique nulls not distinct (user_id, category_id)
);

create index budgets_category_idx on public.budgets (category_id);

create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();
