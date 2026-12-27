-- ════════════════════════════════════════════════════════════════════════
-- Filuza · 5 · Ručno stanje, potraživanja i dugovanja
-- • user_settings.balance_anchor(_on): korisnik upiše koliko stvarno ima na
--   određeni dan; stanje se dalje računa od tog iznosa.
-- • debts: ko duguje meni (receivable) i kome dugujem ja (payable).
-- ════════════════════════════════════════════════════════════════════════

-- ─── Ručno stanje ────────────────────────────────────────────────────────
alter table public.user_settings
  add column balance_anchor    numeric(14, 2),
  add column balance_anchor_on date,
  add constraint user_settings_balance_anchor_pair
    check ((balance_anchor is null) = (balance_anchor_on is null));

-- Stanje na kraju dana p_to.
-- Bez ručnog stanja: svi prihodi − svi rashodi do p_to.
-- S ručnim stanjem X na dan D: X + promjene između D i p_to (unaprijed ili unazad).
create or replace function public.balance_until(p_to date)
returns numeric
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  v_anchor numeric;
  v_on     date;
  v_sum    numeric;
begin
  select s.balance_anchor, s.balance_anchor_on
    into v_anchor, v_on
    from public.user_settings s
   where s.user_id = auth.uid();

  if v_anchor is null then
    select coalesce(sum(case when t.type = 'income' then t.amount else -t.amount end), 0)
      into v_sum
      from public.transactions t
     where t.user_id = auth.uid() and t.occurred_on <= p_to;
    return v_sum::numeric(14, 2);
  end if;

  select coalesce(sum(case when t.type = 'income' then t.amount else -t.amount end), 0)
    into v_sum
    from public.transactions t
   where t.user_id = auth.uid()
     and t.occurred_on > least(v_on, p_to)
     and t.occurred_on <= greatest(v_on, p_to);

  return (case when p_to >= v_on then v_anchor + v_sum else v_anchor - v_sum end)::numeric(14, 2);
end;
$$;

revoke execute on function public.balance_until(date) from public, anon;
grant execute on function public.balance_until(date) to authenticated;

-- ─── Potraživanja i dugovanja ────────────────────────────────────────────
create type public.debt_kind as enum ('receivable', 'payable');

create table public.debts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind         public.debt_kind not null,
  person       text not null check (char_length(btrim(person)) between 1 and 80),
  amount       numeric(12, 2) not null check (amount > 0),
  incurred_on  date not null default current_date,
  due_on       date,
  note         text check (note is null or char_length(note) <= 500),
  -- Kad je dug vraćen; NULL = još otvoren.
  settled_on   date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index debts_user_kind_idx on public.debts (user_id, kind, settled_on);

create trigger debts_set_updated_at
  before update on public.debts
  for each row execute function public.set_updated_at();

alter table public.debts enable row level security;

revoke all on public.debts from anon, authenticated;
grant select, insert, update, delete on public.debts to authenticated;

create policy "debts: vlasnik čita"
  on public.debts for select to authenticated
  using (user_id = (select auth.uid()));

create policy "debts: vlasnik dodaje"
  on public.debts for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "debts: vlasnik mijenja"
  on public.debts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "debts: vlasnik briše"
  on public.debts for delete to authenticated
  using (user_id = (select auth.uid()));
