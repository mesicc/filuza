import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import path from "node:path";

const dir = process.argv[2];
const db = new PGlite();
const ok = (m) => console.log("  ✓", m);
let failed = 0;
const fail = (m, e) => {
  failed++;
  console.log("  ✗", m, e ? `→ ${e.message ?? e}` : "");
};

// ── Supabase-slično okruženje ──
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}'::jsonb);
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth to anon, authenticated;
  grant usage on schema public to anon, authenticated;
  -- bez automatskih dozvola: migracije moraju same dodijeliti prava
  alter default privileges in schema public grant all on sequences to anon, authenticated;
`);

for (const f of fs.readdirSync(dir).sort()) {
  try {
    await db.exec(fs.readFileSync(path.join(dir, f), "utf8"));
    ok(`migracija ${f}`);
  } catch (e) {
    fail(`migracija ${f}`, e);
    process.exit(1);
  }
}

const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users (id, email, raw_user_meta_data) values
  ('${A}', 'a@test.ba', '{"full_name":"Ana Anić"}'), ('${B}', 'b@test.ba', '{}')`);

async function as(uid, sql, params) {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false); set role ${uid ? "authenticated" : "anon"};`);
  try {
    return await db.query(sql, params);
  } finally {
    await db.exec("reset role;");
  }
}
async function expectError(label, fn, needle) {
  try {
    await fn();
    fail(`${label} (očekivana greška)`);
  } catch (e) {
    if (needle && !String(e.message).includes(needle)) fail(label, e);
    else ok(`${label} → odbijeno (${e.message.slice(0, 70)})`);
  }
}

console.log("\nRegistracija:");
{
  const r = await db.query(`select (select count(*) from public.categories where user_id='${A}')::int c,
    (select full_name from public.profiles where id='${A}') n,
    (select currency from public.user_settings where user_id='${A}') cur`);
  const row = r.rows[0];
  row.c === 19 && row.n === "Ana Anić" && row.cur === "BAM" ? ok(`profil, postavke i 19 kategorija (${row.n})`) : fail("okidač registracije " + JSON.stringify(row));
}

console.log("\nRLS izolacija:");
const catA = (await as(A, `select id from public.categories where name='Hrana'`)).rows[0].id;
const catAinc = (await as(A, `select id from public.categories where name='Plaća'`)).rows[0].id;
const catB = (await as(B, `select id from public.categories where name='Hrana'`)).rows[0].id;
{
  const r = await as(A, `select count(*)::int c from public.categories`);
  r.rows[0].c === 19 ? ok("A vidi samo svojih 19 kategorija") : fail("A vidi " + r.rows[0].c);
}
await as(A, `insert into public.transactions (category_id, type, title, amount, occurred_on) values ($1,'expense','Konzum',45.50,'2026-12-01')`, [catA]);
ok("A dodaje transakciju (user_id iz sesije)");
{
  const r = await as(B, `select count(*)::int c from public.transactions`);
  r.rows[0].c === 0 ? ok("B ne vidi transakcije korisnika A") : fail("B vidi tuđe transakcije");
  const u = await as(B, `update public.transactions set amount = 1 returning id`);
  u.rows.length === 0 ? ok("B ne može izmijeniti tuđu transakciju") : fail("B izmijenio tuđu");
  const d = await as(B, `delete from public.transactions returning id`);
  d.rows.length === 0 ? ok("B ne može obrisati tuđu transakciju") : fail("B obrisao tuđu");
  const p = await as(B, `select count(*)::int c from public.profiles`);
  p.rows[0].c === 1 ? ok("B vidi samo svoj profil") : fail("profili " + p.rows[0].c);
}
await expectError("B ubacuje red s user_id korisnika A", () =>
  as(B, `insert into public.transactions (user_id, category_id, type, title, amount, occurred_on) values ($1,$2,'expense','x',1,'2026-12-01')`, [A, catB]), "row-level security");
await expectError("B koristi kategoriju korisnika A", () =>
  as(B, `insert into public.transactions (category_id, type, title, amount, occurred_on) values ($1,'expense','x',1,'2026-12-01')`, [catA]), "foreign key");
await expectError("A prebacuje svoju transakciju na korisnika B", () =>
  as(A, `update public.transactions set user_id = $1`, [B]), "row-level security");
await expectError("anon čita transakcije", () => as(null, `select * from public.transactions`), "permission denied");
await expectError("anon poziva statistiku", () => as(null, `select * from public.period_summary('2026-01-01','2026-12-31')`), "permission denied");

console.log("\nOgraničenja:");
await expectError("negativan iznos", () => as(A, `insert into public.transactions (category_id,type,title,amount,occurred_on) values ($1,'expense','x',-5,'2026-12-01')`, [catA]), "check");
await expectError("nula", () => as(A, `insert into public.transactions (category_id,type,title,amount,occurred_on) values ($1,'expense','x',0,'2026-12-01')`, [catA]), "check");
await expectError("prihod u kategoriji rashoda", () => as(A, `insert into public.transactions (category_id,type,title,amount,occurred_on) values ($1,'income','x',5,'2026-12-01')`, [catA]), "foreign key");
await expectError("prazan naziv", () => as(A, `insert into public.transactions (category_id,type,title,amount,occurred_on) values ($1,'expense','   ',5,'2026-12-01')`, [catA]), "check");
{
  const r = await as(A, `insert into public.transactions (category_id,type,title,amount,occurred_on) values ($1,'expense','Zaokruži',10.005,'2026-12-02') returning amount`, [catA]);
  r.rows[0].amount === "10.01" || r.rows[0].amount === 10.01 ? ok(`NUMERIC(12,2): 10.005 → ${r.rows[0].amount}`) : fail("numeric " + r.rows[0].amount);
}
await expectError("duplikat naziva kategorije (bez obzira na velika slova)", () =>
  as(A, `insert into public.categories (name,type) values ('hrana','expense')`), "duplicate");
await as(A, `insert into public.budgets (category_id, amount) values (null, 1000)`);
await expectError("drugi ukupni budžet", () => as(A, `insert into public.budgets (category_id, amount) values (null, 500)`), "duplicate");
await expectError("budžet za kategoriju prihoda", () => as(A, `insert into public.budgets (category_id, amount) values ($1, 500)`, [catAinc]), "foreign key");
await as(A, `insert into public.budgets (category_id, amount) values ($1, 300)`, [catA]);
ok("budžet za kategoriju rashoda");

console.log("\nPonavljajuće stavke:");
await db.exec(`reset role`);
const today = (await db.query(`select current_date::text d`)).rows[0].d;
{
  const r = await as(A, `insert into public.recurring_transactions (category_id,type,title,amount,day_of_month,start_date,next_run)
    values ($1,'expense','Netflix',22,31,(current_date - interval '3 months')::date, '2000-01-01') returning next_run::text`, [catA]);
  ok(`kreirano; next_run iz baze = ${r.rows[0].next_run} (klijentska vrijednost ignorisana)`);
  const n1 = (await as(A, `select public.process_due_recurring() n`)).rows[0].n;
  const n2 = (await as(A, `select public.process_due_recurring() n`)).rows[0].n;
  const c = (await as(A, `select count(*)::int c, count(distinct occurred_on)::int d from public.transactions where recurring_id is not null`)).rows[0];
  n1 >= 3 && n2 === 0 && c.c === c.d ? ok(`1. poziv evidentirao ${n1}, 2. poziv ${n2} – bez duplikata (${c.c} transakcija)`) : fail(`n1=${n1} n2=${n2} ${JSON.stringify(c)}`);
  const dates = (await as(A, `select string_agg(occurred_on::text, ', ' order by occurred_on) s from public.transactions where recurring_id is not null`)).rows[0].s;
  ok(`datumi (31. → zadnji dan mjeseca): ${dates}`);
  const b = (await as(B, `select public.process_due_recurring() n`)).rows[0].n;
  b === 0 ? ok("B ne pokreće tuđe ponavljajuće stavke") : fail("B evidentirao " + b);
  const fut = (await as(A, `select public.process_due_recurring((current_date + interval '1 year')::date) n`)).rows[0].n;
  fut <= 1 ? ok(`datum u budućnosti se ograničava (evidentirano ${fut})`) : fail("budućnost " + fut);
}
{
  const r = (await db.query(`select public.recurring_first_on_or_after('2026-02-10', 31)::text a, public.recurring_after('2026-01-31', 31)::text b, public.recurring_after('2028-01-31', 30)::text c`)).rows[0];
  r.a === "2026-02-28" && r.b === "2026-02-28" && r.c === "2028-02-29" ? ok(`kalendar: ${r.a}, ${r.b}, ${r.c} (prestupna)`) : fail(JSON.stringify(r));
}

console.log("\nBrisanje kategorije:");
const piće = (await as(A, `select id from public.categories where name='Piće'`)).rows[0].id;
await expectError("brisanje korištene kategorije bez cilja", () => as(A, `select public.delete_category($1)`, [catA]), "category_in_use");
await expectError("direktan DELETE korištene kategorije", () => as(A, `delete from public.categories where id=$1`, [catA]), "foreign key");
await expectError("premještanje u kategoriju prihoda", () => as(A, `select public.delete_category($1,$2)`, [catA, catAinc]), "type_mismatch");
await expectError("premještanje u tuđu kategoriju", () => as(A, `select public.delete_category($1,$2)`, [catA, catB]), "invalid_target");
{
  const before = (await as(A, `select count(*)::int c from public.transactions`)).rows[0].c;
  await as(A, `select public.delete_category($1,$2)`, [catA, piće]);
  const r = (await as(A, `select count(*)::int c, count(*) filter (where category_id=$1)::int p from public.transactions`, [piće])).rows[0];
  const bud = (await as(A, `select count(*)::int c from public.budgets where category_id=$1`, [piće])).rows[0].c;
  const rec = (await as(A, `select count(*)::int c from public.recurring_transactions where category_id=$1`, [piće])).rows[0].c;
  r.c === before && r.p === before && bud === 1 && rec === 1
    ? ok(`obrisana „Hrana“; ${r.c} transakcija, budžet i ponavljanje premješteni u „Piće“`)
    : fail(JSON.stringify({ before, r, bud, rec }));
}

console.log("\nStatistika:");
{
  const s = (await as(A, `select * from public.period_summary('2000-01-01', current_date + 1)`)).rows[0];
  ok(`period_summary: prihod ${s.income}, rashod ${s.expense}, ${s.tx_count} transakcija, najveći rashod ${s.max_expense} („${s.max_expense_title}“)`);
  const m = (await as(A, `select count(*)::int c from public.monthly_totals((current_date - interval '11 months')::date, current_date)`)).rows[0].c;
  m === 12 ? ok("monthly_totals vraća 12 mjeseci (i prazne)") : fail("mjeseci " + m);
  const bal = (await as(A, `select public.balance_until(current_date + 1) b`)).rows[0].b;
  ok(`balance_until: ${bal}`);
  const sb = (await as(B, `select * from public.period_summary('2000-01-01', current_date + 1)`)).rows[0];
  Number(sb.expense) === 0 ? ok("B u statistici ne vidi podatke korisnika A") : fail("B statistika " + sb.expense);
}

console.log("\nRučno stanje:");
{
  await db.exec(`reset role`);
  const auto = Number((await as(A, `select public.balance_until(current_date) b`)).rows[0].b);
  await as(A, `update public.user_settings set balance_anchor = 500, balance_anchor_on = current_date - 1`);
  const day = Number((await as(A, `select coalesce(sum(case when type='income' then amount else -amount end),0) s
    from public.transactions where occurred_on = current_date`)).rows[0].s);
  const now = Number((await as(A, `select public.balance_until(current_date) b`)).rows[0].b);
  const at = Number((await as(A, `select public.balance_until(current_date - 1) b`)).rows[0].b);
  at === 500 && now === 500 + day ? ok(`stanje 500 jučer → danas ${now} (automatski bi bilo ${auto})`) : fail(JSON.stringify({ at, now, day }));
  const back = Number((await as(A, `select public.balance_until('2000-01-01') b`)).rows[0].b);
  const before = Number((await as(A, `select coalesce(sum(case when type='income' then amount else -amount end),0) s
    from public.transactions where occurred_on > '2000-01-01' and occurred_on <= current_date - 1`)).rows[0].s);
  Math.abs(back - (500 - before)) < 0.001 ? ok(`računa se i unazad (${back})`) : fail(`unazad ${back} vs ${500 - before}`);
  await expectError("ručni iznos bez datuma", () => as(A, `update public.user_settings set balance_anchor_on = null`), "check");
  const b = Number((await as(B, `select public.balance_until(current_date) b`)).rows[0].b);
  b === 0 ? ok("ručno stanje korisnika A ne utiče na B") : fail("B stanje " + b);
  await as(A, `update public.user_settings set balance_anchor = null, balance_anchor_on = null`);
  const reset = Number((await as(A, `select public.balance_until(current_date) b`)).rows[0].b);
  reset === auto ? ok("vraćeno na automatsko računanje") : fail(`reset ${reset} vs ${auto}`);
}

console.log("\nPotraživanja i dugovanja:");
{
  await as(A, `insert into public.debts (kind, person, amount) values ('receivable','Niho',150), ('payable','Banka',1000)`);
  ok("A upisuje potraživanje i dugovanje (user_id iz sesije)");
  const r = await as(B, `select count(*)::int c from public.debts`);
  r.rows[0].c === 0 ? ok("B ne vidi tuđe dugove") : fail("B vidi " + r.rows[0].c);
  const u = await as(B, `update public.debts set amount = 1 returning id`);
  u.rows.length === 0 ? ok("B ne može izmijeniti tuđi dug") : fail("B izmijenio dug");
  const d = await as(B, `delete from public.debts returning id`);
  d.rows.length === 0 ? ok("B ne može obrisati tuđi dug") : fail("B obrisao dug");
  await expectError("B upisuje dug na korisnika A", () =>
    as(B, `insert into public.debts (user_id, kind, person, amount) values ($1,'payable','x',1)`, [A]), "row-level security");
  await expectError("dug s iznosom 0", () => as(A, `insert into public.debts (kind, person, amount) values ('payable','x',0)`), "check");
  await expectError("dug bez osobe", () => as(A, `insert into public.debts (kind, person, amount) values ('payable','  ',5)`), "check");
  await expectError("anon čita dugove", () => as(null, `select * from public.debts`), "permission denied");
  const s = await as(A, `update public.debts set settled_on = current_date where person='Niho' returning id`);
  s.rows.length === 1 ? ok("A označava potraživanje kao vraćeno") : fail("settle");
}

console.log("\nDemo podaci:");
{
  const n = (await as(B, `select public.seed_demo_data() n`)).rows[0].n;
  const c = (await as(B, `select count(*)::int c from public.transactions`)).rows[0].c;
  n > 0 && n === c ? ok(`B dobio ${c} demo transakcija`) : fail(`n=${n} c=${c}`);
  await expectError("ponovno učitavanje demo podataka", () => as(B, `select public.seed_demo_data()`), "already_has_data");
  const a = (await as(A, `select count(*)::int c from public.transactions where title='Plata'`)).rows[0].c;
  a === 0 ? ok("demo podaci korisnika B nisu u računu A") : fail("A ima demo");
}

console.log(failed ? `\n${failed} TEST(OVA) PALO` : "\nSvi testovi prošli.");
process.exit(failed ? 1 : 0);
