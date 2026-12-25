-- ════════════════════════════════════════════════════════════════════════
-- Filuza · 3/4 · Funkcije i okidači
--  • handle_new_user        – profil, postavke i početne kategorije pri registraciji
--  • ponavljajuće stavke     – raspored (next_run) i evidentiranje dospjelih bez duplikata
--  • delete_category        – sigurno brisanje uz premještanje transakcija
--  • statistika             – zbirovi se računaju u bazi (NUMERIC, bez limita od 1000 redova)
-- Sve funkcije koje poziva klijent su SECURITY INVOKER: RLS i dalje vrijedi.
-- ════════════════════════════════════════════════════════════════════════

-- ─── Početne kategorije ──────────────────────────────────────────────────
create or replace function public.create_default_categories(p_user uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.categories (user_id, name, type, icon, color, is_default)
  values
    (p_user, 'Hrana',        'expense', 'shopping-basket', '#0D9488', true),
    (p_user, 'Piće',         'expense', 'coffee',          '#B45309', true),
    (p_user, 'Gorivo',       'expense', 'fuel',            '#F97316', true),
    (p_user, 'Prijevoz',     'expense', 'bus',             '#E5484D', true),
    (p_user, 'Stanarina',    'expense', 'house',           '#2563EB', true),
    (p_user, 'Režije',       'expense', 'zap',             '#E6AA4E', true),
    (p_user, 'Teretana',     'expense', 'dumbbell',        '#16A34A', true),
    (p_user, 'Odjeća',       'expense', 'shirt',           '#8B5CF6', true),
    (p_user, 'Zabava',       'expense', 'clapperboard',    '#DB2777', true),
    (p_user, 'Pretplate',    'expense', 'tv',              '#6366F1', true),
    (p_user, 'Zdravlje',     'expense', 'heart-pulse',     '#E11D48', true),
    (p_user, 'Obrazovanje',  'expense', 'graduation-cap',  '#0EA5E9', true),
    (p_user, 'Ostalo',       'expense', 'circle-ellipsis', '#94A3B8', true),
    (p_user, 'Plaća',        'income',  'briefcase',       '#16A34A', true),
    (p_user, 'Freelance',    'income',  'laptop',          '#0D9488', true),
    (p_user, 'Džeparac',     'income',  'hand-coins',      '#E6AA4E', true),
    (p_user, 'Poklon',       'income',  'gift',            '#DB2777', true),
    (p_user, 'Povrat novca', 'income',  'undo-2',          '#0EA5E9', true),
    (p_user, 'Ostalo',       'income',  'coins',           '#94A3B8', true)
  on conflict do nothing;
$$;

revoke execute on function public.create_default_categories(uuid) from public, anon, authenticated;

-- ─── Novi korisnik (okidač na auth.users) ────────────────────────────────
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120))
  on conflict (id) do nothing;

  insert into public.user_settings (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  perform public.create_default_categories(new.id);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Ponavljajuće stavke: raspored ───────────────────────────────────────
-- Dan u mjesecu, ograničen na zadnji dan (31. u februaru → 28./29.).
create or replace function public.month_day(p_year int, p_month int, p_day int)
returns date
language sql
immutable
set search_path = ''
as $$
  select make_date(
    p_year,
    p_month,
    least(p_day, extract(day from (make_date(p_year, p_month, 1) + interval '1 month - 1 day'))::int)
  );
$$;

-- Prvo dospijeće na dan ili nakon `p_date`.
create or replace function public.recurring_first_on_or_after(p_date date, p_day int)
returns date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_candidate date := public.month_day(extract(year from p_date)::int, extract(month from p_date)::int, p_day);
  v_next date;
begin
  if v_candidate >= p_date then
    return v_candidate;
  end if;
  v_next := (date_trunc('month', p_date::timestamp) + interval '1 month')::date;
  return public.month_day(extract(year from v_next)::int, extract(month from v_next)::int, p_day);
end;
$$;

-- Dospijeće u mjesecu nakon `p_date`.
create or replace function public.recurring_after(p_date date, p_day int)
returns date
language sql
immutable
set search_path = ''
as $$
  select public.month_day(
    extract(year from (date_trunc('month', p_date::timestamp) + interval '1 month'))::int,
    extract(month from (date_trunc('month', p_date::timestamp) + interval '1 month'))::int,
    p_day
  );
$$;

-- next_run računa baza: pri kreiranju, promjeni rasporeda i ponovnom aktiviranju.
create or replace function public.recurring_schedule()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_last date;
begin
  if tg_op = 'INSERT' then
    new.next_run := public.recurring_first_on_or_after(new.start_date, new.day_of_month);
  elsif new.day_of_month is distinct from old.day_of_month
     or new.start_date is distinct from old.start_date then
    -- Već evidentirana dospijeća se ne ponavljaju.
    select max(occurred_on) + 1 into v_last
      from public.transactions where recurring_id = new.id;
    new.next_run := public.recurring_first_on_or_after(
      greatest(new.start_date, coalesce(v_last, new.start_date)), new.day_of_month);
  elsif new.is_active and not old.is_active then
    -- Ponovno aktiviranje: propuštena dospijeća dok je stavka bila pauzirana se preskaču.
    new.next_run := public.recurring_first_on_or_after(greatest(new.start_date, current_date), new.day_of_month);
  end if;
  return new;
end;
$$;

create trigger recurring_schedule
  before insert or update on public.recurring_transactions
  for each row execute function public.recurring_schedule();

-- ─── Ponavljajuće stavke: evidentiranje dospjelih ────────────────────────
-- Poziva se pri otvaranju aplikacije (nema potrebe za plaćenim cron servisom).
-- Jedinstveni indeks (recurring_id, occurred_on) garantuje da paralelni pozivi
-- ne naprave duplikat; `for update skip locked` sprječava dupli posao.
create or replace function public.process_due_recurring(p_today date default current_date)
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  r record;
  v_uid uuid := auth.uid();
  v_date date;
  v_guard int;
  v_rows int;
  v_count int := 0;
begin
  if v_uid is null then
    return 0;
  end if;
  -- Klijent šalje lokalni datum (vremenska zona); ne smije ići u budućnost.
  p_today := least(coalesce(p_today, current_date), current_date + 1);

  for r in
    select * from public.recurring_transactions
     where user_id = v_uid and is_active and next_run <= p_today
     for update skip locked
  loop
    v_date := r.next_run;
    v_guard := 0;
    while v_date <= p_today and (r.end_date is null or v_date <= r.end_date) and v_guard < 120 loop
      insert into public.transactions (user_id, category_id, type, title, amount, occurred_on, note, recurring_id)
      values (r.user_id, r.category_id, r.type, r.title, r.amount, v_date, r.note, r.id)
      on conflict (recurring_id, occurred_on) where recurring_id is not null do nothing;
      get diagnostics v_rows = row_count;
      v_count := v_count + v_rows;
      v_date := public.recurring_after(v_date, r.day_of_month);
      v_guard := v_guard + 1;
    end loop;

    update public.recurring_transactions
       set next_run = v_date,
           is_active = (r.end_date is null or v_date <= r.end_date)
     where id = r.id;
  end loop;

  return v_count;
end;
$$;

-- ─── Brisanje kategorije uz premještanje ─────────────────────────────────
-- Transakcije i ponavljajuće stavke se premještaju u `p_target` (isti tip).
-- Bez `p_target` brisanje korištene kategorije se odbija – ništa se ne briše kaskadno.
create or replace function public.delete_category(p_id uuid, p_target uuid default null)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_cat public.categories;
  v_target public.categories;
  v_used bigint;
begin
  select * into v_cat from public.categories where id = p_id and user_id = v_uid;
  if not found then
    raise exception 'category_not_found' using errcode = 'P0002';
  end if;

  select (select count(*) from public.transactions where category_id = p_id)
       + (select count(*) from public.recurring_transactions where category_id = p_id)
    into v_used;

  if p_target is not null then
    select * into v_target from public.categories where id = p_target and user_id = v_uid;
    if not found or v_target.id = v_cat.id then
      raise exception 'invalid_target' using errcode = 'P0001';
    end if;
    if v_target.type <> v_cat.type then
      raise exception 'type_mismatch' using errcode = 'P0001';
    end if;
  elsif v_used > 0 then
    raise exception 'category_in_use' using errcode = 'P0001';
  end if;

  if p_target is not null then
    update public.transactions set category_id = p_target where category_id = p_id and user_id = v_uid;
    update public.recurring_transactions set category_id = p_target where category_id = p_id and user_id = v_uid;
    -- Budžet kategorije prelazi na ciljnu, osim ako ona već ima svoj.
    if not exists (select 1 from public.budgets where category_id = p_target and user_id = v_uid) then
      update public.budgets set category_id = p_target where category_id = p_id and user_id = v_uid;
    end if;
  end if;

  delete from public.categories where id = p_id and user_id = v_uid;
end;
$$;

-- ─── Statistika ──────────────────────────────────────────────────────────
-- Zbir za period [p_from, p_to].
create or replace function public.period_summary(p_from date, p_to date)
returns table (
  income numeric,
  expense numeric,
  tx_count bigint,
  expense_count bigint,
  max_expense numeric,
  max_expense_title text,
  max_expense_date date
)
language sql
stable
security invoker
set search_path = ''
as $$
  with t as (
    select * from public.transactions
     where user_id = auth.uid() and occurred_on between p_from and p_to
  ),
  top as (
    select amount, title, occurred_on from t
     where type = 'expense'
     order by amount desc, occurred_on desc
     limit 1
  )
  select
    coalesce(sum(t.amount) filter (where t.type = 'income'), 0)::numeric(14, 2),
    coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::numeric(14, 2),
    count(t.*),
    count(t.*) filter (where t.type = 'expense'),
    (select amount from top),
    (select title from top),
    (select occurred_on from top)
  from t;
$$;

-- Stanje (prihodi − rashodi) zaključno s datumom.
create or replace function public.balance_until(p_to date)
returns numeric
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(sum(case when type = 'income' then amount else -amount end), 0)::numeric(14, 2)
    from public.transactions
   where user_id = auth.uid() and occurred_on <= p_to;
$$;

-- Prihodi i rashodi po mjesecima (i mjeseci bez transakcija, s nulama).
create or replace function public.monthly_totals(p_from date, p_to date)
returns table (month date, income numeric, expense numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m::date,
    coalesce(sum(t.amount) filter (where t.type = 'income'), 0)::numeric(14, 2),
    coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::numeric(14, 2)
  from generate_series(date_trunc('month', p_from::timestamp), date_trunc('month', p_to::timestamp), interval '1 month') as m
  left join public.transactions t
    on t.user_id = auth.uid()
   and t.occurred_on >= m::date
   and t.occurred_on < (m + interval '1 month')::date
   and t.occurred_on between p_from and p_to
  group by m
  order by m;
$$;

-- Prihodi i rashodi po danima.
create or replace function public.daily_totals(p_from date, p_to date)
returns table (day date, income numeric, expense numeric)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    d::date,
    coalesce(sum(t.amount) filter (where t.type = 'income'), 0)::numeric(14, 2),
    coalesce(sum(t.amount) filter (where t.type = 'expense'), 0)::numeric(14, 2)
  from generate_series(p_from::timestamp, p_to::timestamp, interval '1 day') as d
  left join public.transactions t
    on t.user_id = auth.uid() and t.occurred_on = d::date
  group by d
  order by d;
$$;

-- Zbir po kategorijama za tip (rashod/prihod), od najveće.
create or replace function public.category_totals(p_from date, p_to date, p_type public.tx_type default 'expense')
returns table (category_id uuid, name text, icon text, color text, total numeric, tx_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id, c.name, c.icon, c.color, sum(t.amount)::numeric(14, 2), count(*)
    from public.transactions t
    join public.categories c on c.id = t.category_id
   where t.user_id = auth.uid()
     and t.type = p_type
     and t.occurred_on between p_from and p_to
   group by c.id
   order by sum(t.amount) desc, count(*) desc;
$$;

-- Broj transakcija po kategoriji (stranica Kategorije).
create or replace function public.category_usage()
returns table (category_id uuid, tx_count bigint, recurring_count bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id,
         (select count(*) from public.transactions t where t.category_id = c.id),
         (select count(*) from public.recurring_transactions r where r.category_id = c.id)
    from public.categories c
   where c.user_id = auth.uid();
$$;

-- ─── Prava izvršavanja ───────────────────────────────────────────────────
revoke execute on function
  public.process_due_recurring(date),
  public.delete_category(uuid, uuid),
  public.period_summary(date, date),
  public.balance_until(date),
  public.monthly_totals(date, date),
  public.daily_totals(date, date),
  public.category_totals(date, date, public.tx_type),
  public.category_usage()
from public, anon;

grant execute on function
  public.process_due_recurring(date),
  public.delete_category(uuid, uuid),
  public.period_summary(date, date),
  public.balance_until(date),
  public.monthly_totals(date, date),
  public.daily_totals(date, date),
  public.category_totals(date, date, public.tx_type),
  public.category_usage()
to authenticated;

-- Pomoćne funkcije za datume: samo za prijavljene (pozivaju ih okidači i
-- process_due_recurring u ime korisnika); neprijavljeni ih ne mogu zvati preko API-ja.
revoke execute on function
  public.month_day(int, int, int),
  public.recurring_first_on_or_after(date, int),
  public.recurring_after(date, int),
  public.recurring_schedule(),
  public.set_updated_at()
from public, anon;

grant execute on function
  public.month_day(int, int, int),
  public.recurring_first_on_or_after(date, int),
  public.recurring_after(date, int)
to authenticated;
