-- ════════════════════════════════════════════════════════════════════════
-- Filuza · 4/4 · OPCIONALNI demo podaci (samo za testiranje)
-- Ne puni bazu sama. Prijavljeni korisnik je poziva iz Postavki
-- („Učitaj demo podatke“) i dobija ~6 mjeseci primjera u SVOM računu.
-- Ako ti ne treba, ovu migraciju možeš preskočiti.
-- ════════════════════════════════════════════════════════════════════════

create or replace function public.seed_demo_data()
returns integer
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_month date;
  v_m int;
  v_count int := 0;
  v_cat jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  if exists (select 1 from public.transactions where user_id = v_uid) then
    raise exception 'already_has_data' using errcode = 'P0001';
  end if;

  -- Mapa naziv:tip → id kategorije (početne kategorije iz registracije).
  select jsonb_object_agg(name || ':' || type, id) into v_cat
    from public.categories where user_id = v_uid and is_default;
  if v_cat is null or not (v_cat ? 'Hrana:expense') then
    raise exception 'missing_default_categories' using errcode = 'P0001';
  end if;

  for v_m in 0..5 loop
    v_month := (date_trunc('month', current_date::timestamp) - make_interval(months => v_m))::date;

    insert into public.transactions (user_id, category_id, type, title, amount, occurred_on)
    select v_uid, (v_cat ->> (x.cat || ':' || x.typ))::uuid, x.typ::public.tx_type, x.title,
           round((x.amount * (0.85 + random() * 0.3))::numeric, 2),
           least(v_month + x.day - 1, current_date)
      from (values
        ('Plaća',     'income',  'Plata',              1, 1800.00),
        ('Freelance', 'income',  'Web projekat',       14, 350.00),
        ('Stanarina', 'expense', 'Stanarina',           2, 450.00),
        ('Režije',    'expense', 'Struja i voda',       5, 95.00),
        ('Pretplate', 'expense', 'Netflix',             7, 22.00),
        ('Pretplate', 'expense', 'Spotify',             7, 11.00),
        ('Teretana',  'expense', 'Članarina teretana',  3, 50.00),
        ('Hrana',     'expense', 'Konzum',              4, 68.00),
        ('Hrana',     'expense', 'Bingo',              11, 54.00),
        ('Hrana',     'expense', 'Pekara',             16, 12.50),
        ('Hrana',     'expense', 'Pijaca',             22, 37.00),
        ('Piće',      'expense', 'Kafa s prijateljima', 9, 14.00),
        ('Piće',      'expense', 'Izlazak',            19, 32.00),
        ('Gorivo',    'expense', 'Gorivo',              6, 70.00),
        ('Gorivo',    'expense', 'Gorivo',             20, 65.00),
        ('Prijevoz',  'expense', 'Taksi',              13, 9.00),
        ('Zabava',    'expense', 'Kino',               17, 16.00),
        ('Odjeća',    'expense', 'Patike',             24, 120.00),
        ('Zdravlje',  'expense', 'Apoteka',            12, 23.00)
      ) as x (cat, typ, title, day, amount)
     where v_month + x.day - 1 <= current_date;

    v_count := v_count + (select count(*) from public.transactions
                           where user_id = v_uid and occurred_on >= v_month
                             and occurred_on < (v_month + interval '1 month')::date);
  end loop;

  insert into public.budgets (user_id, category_id, amount) values
    (v_uid, null, 1500.00),
    (v_uid, (v_cat ->> 'Hrana:expense')::uuid, 300.00),
    (v_uid, (v_cat ->> 'Gorivo:expense')::uuid, 150.00),
    (v_uid, (v_cat ->> 'Zabava:expense')::uuid, 100.00)
  on conflict do nothing;

  return v_count;
end;
$$;

revoke execute on function public.seed_demo_data() from public, anon;
grant execute on function public.seed_demo_data() to authenticated;
