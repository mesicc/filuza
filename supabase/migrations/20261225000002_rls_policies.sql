-- ════════════════════════════════════════════════════════════════════════
-- Filuza · 2/4 · Row Level Security
-- Svaki korisnik čita i mijenja ISKLJUČIVO svoje redove. Provjera je u bazi,
-- pa ne zavisi od filtera na frontendu. `anon` nema nikakav pristup.
-- `(select auth.uid())` umjesto `auth.uid()` – Postgres ga izračuna jednom po upitu.
-- ════════════════════════════════════════════════════════════════════════

alter table public.profiles               enable row level security;
alter table public.user_settings          enable row level security;
alter table public.categories             enable row level security;
alter table public.transactions           enable row level security;
alter table public.budgets                enable row level security;
alter table public.recurring_transactions enable row level security;

-- Neprijavljeni (anon) ne dobijaju ni SELECT na korisničke tabele, a
-- prijavljenima se oduzimaju i automatske dozvole (npr. TRUNCATE, koji zaobilazi RLS).
revoke all on public.profiles, public.user_settings, public.categories,
  public.transactions, public.budgets, public.recurring_transactions from anon, authenticated;

-- Prijavljeni (authenticated) dobijaju samo potrebne dozvole – eksplicitno, pa
-- migracija radi i kad je u Supabaseu isključeno „Grant API access to new
-- tables automatically“. Koje redove vide i dalje određuje RLS ispod.
grant usage on schema public to authenticated;
grant select, update on public.profiles, public.user_settings to authenticated;
grant select, insert, update, delete on public.categories, public.transactions,
  public.budgets, public.recurring_transactions to authenticated;

-- ─── profiles: red kreira okidač pri registraciji; korisnik ga čita i mijenja ───
create policy "profiles: vlasnik čita"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles: vlasnik mijenja"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ─── user_settings ───
create policy "user_settings: vlasnik čita"
  on public.user_settings for select to authenticated
  using (user_id = (select auth.uid()));

create policy "user_settings: vlasnik mijenja"
  on public.user_settings for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ─── categories, transactions, budgets, recurring_transactions: pun CRUD nad svojim redovima ───
do $$
declare
  t text;
begin
  foreach t in array array['categories', 'transactions', 'budgets', 'recurring_transactions']
  loop
    execute format(
      'create policy %I on public.%I for select to authenticated using (user_id = (select auth.uid()))',
      t || ': vlasnik čita', t);
    execute format(
      'create policy %I on public.%I for insert to authenticated with check (user_id = (select auth.uid()))',
      t || ': vlasnik dodaje', t);
    execute format(
      'create policy %I on public.%I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))',
      t || ': vlasnik mijenja', t);
    execute format(
      'create policy %I on public.%I for delete to authenticated using (user_id = (select auth.uid()))',
      t || ': vlasnik briše', t);
  end loop;
end;
$$;

-- user_id se popunjava automatski iz sesije, pa ga klijent ne mora (i ne može lažno) slati.
alter table public.categories             alter column user_id set default auth.uid();
alter table public.transactions           alter column user_id set default auth.uid();
alter table public.budgets                alter column user_id set default auth.uid();
alter table public.recurring_transactions alter column user_id set default auth.uid();
