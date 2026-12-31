# Filuza

Web aplikacija za praćenje ličnih prihoda i rashoda, napravljena za tržište Balkana (KM, bosanski/hrvatski/srpski, datumi DD.MM.YYYY).
Svaki korisnik ima svoj račun i vidi **isključivo svoje podatke**. To osigurava baza (Row Level Security), a ne samo frontend.

- **Dashboard**:
  - ukupni prihodi, rashodi, trenutno stanje i stopa štednje;
  - grafikon za 12 mjeseci i krug potrošnje po kategorijama;
  - zadnjih 10 transakcija, najveća kategorija, poređenje s prošlim mjesecom i napredak budžeta.
- **Transakcije**: dodavanje, uređivanje i brisanje (uz potvrdu). Pretraga, filteri (tip, kategorija, datum), sortiranje i paginacija. Brzo dodavanje s bilo kojeg ekrana.
- **Kategorije**:
  - 19 zadanih kategorija (13 rashoda i 6 prihoda) se kreiraju pri registraciji;
  - vlastite kategorije s ikonom i bojom;
  - brisanje kategorije koja se koristi premješta transakcije u drugu kategoriju i ništa ne briše.
- **Trenutno stanje**: računa se samo (svi prihodi − svi rashodi), a može se i ručno upisati koliko stvarno imaš na neki dan; od tog dana Filuza dalje dodaje prihode i oduzima rashode.
- **Ušteđeno ovaj mjesec**: prihodi − rashodi odabranog mjeseca i koliki dio prihoda je ostao.
- **Dugovi**: potraživanja (ko tebi duguje) i dugovanja (kome ti duguješ), s rokom, bilješkom i oznakom „vraćeno“. Zbir je i na početnoj.
- **Budžeti**: ukupni mjesečni i po kategorijama, s upozorenjem na 80% i pri prekoračenju.
- **Ponavljajuće stavke**: mjesečno (stanarina, pretplate, plaća…). Evidentiraju se automatski bez plaćenog crona i bez duplikata.
- **Statistika**:
  - mjesec, godina ili prilagođeni raspon;
  - kretanje kroz vrijeme, kategorije, poređenje s prethodnim periodom i godišnji pregled;
  - prosječni dnevni rashod, najveći trošak i najčešća kategorija.
- **Postavke**: ime, email, lozinka, valuta (KM, €, RSD, kn – samo prikaz, bez konverzije), jezik (spremno za engleski), svijetla/tamna tema, demo podaci, odjava.

---

## Sadržaj

1. [Tehnologije](#1-tehnologije)
2. [Struktura projekta](#2-struktura-projekta)
3. [Lokalno pokretanje](#3-lokalno-pokretanje)
4. [Supabase: projekt, migracije i Auth](#4-supabase-projekt-migracije-i-auth)
5. [Environment varijable](#5-environment-varijable)
6. [GitHub](#6-github)
7. [Deploy na Vercel](#7-deploy-na-vercel)
8. [Backup baze](#8-backup-baze)
9. [Vlastita domena (kasnije)](#9-vlastita-domena-kasnije)
10. [Sigurnost: kako je zaštićeno](#10-sigurnost-kako-je-zaštićeno)
11. [Testovi i provjere](#11-testovi-i-provjere)
12. [Česti problemi](#12-česti-problemi)

---

## 1. Tehnologije

| Sloj | Izbor |
|---|---|
| Frontend | Next.js 15 (App Router, Server Components, Server Actions), React 19, TypeScript |
| Stil | Tailwind CSS v4, fontovi Inter i Manrope, ikone Lucide |
| Grafikoni | Recharts |
| Validacija | Zod (ista šema na klijentu i na serveru) |
| Baza i prijava | Supabase (PostgreSQL + Supabase Auth, `@supabase/ssr`) |
| Hosting | Vercel Hobby (besplatno) + Supabase Free + privatni GitHub repozitorij |

Nema PHP-a, MySQL-a, Firebasea ni plaćenih servisa.

## 2. Struktura projekta

```
src/
  app/
    (marketing)/            početna, /uslovi, /privatnost
    (auth)/                 /login, /register, /forgot-password, /reset-password
    (dashboard)/            zaštićeni dio: dashboard, transactions, categories,
                            budgets, recurring, analytics, settings
                            (+ layout sa navigacijom, loading.tsx, error.tsx)
    auth/confirm/route.ts   odredište linkova iz emaila (potvrda, reset lozinke)
  components/
    ui/                     dugmad, polja, modal, toast, potvrda, prazna stanja…
    layout/                 sidebar, gornja traka, mobilna navigacija
    dashboard/ transactions/ categories/ budgets/ recurring/ analytics/ settings/
    charts/                 Recharts grafikoni
  lib/
    supabase/               klijenti (browser, server, middleware)
    actions/                Server Actions (sve izmjene podataka, uz Zod validaciju)
    data/                   čitanje podataka (server)
    validations/            Zod šeme
    i18n/                   rječnici (bs; arhitektura spremna za en)
    utils/                  formatiranje iznosa i datuma
  middleware.ts             osvježava sesiju i štiti privatne rute
  types/database.ts         TypeScript tipovi baze
supabase/
  migrations/               SQL migracije (pokreću se redom)
  tests/db.test.mjs         testovi baze i RLS-a (lokalno, bez Dockera)
.env.example                popis potrebnih varijabli (bez vrijednosti)
```

## 3. Lokalno pokretanje

Potrebno: **Node.js 20+** (preporuka 22 ili 24) i npm.

```bash
npm install
```

```bash
cp .env.example .env.local
```

Upiši vrijednosti u `.env.local` (vidi [korak 4](#4-supabase-projekt-migracije-i-auth) i [korak 5](#5-environment-varijable)), pa pokreni:

```bash
npm run dev
```

Aplikacija je na <http://localhost:3000>. Bez Supabase ključeva radi samo javni dio, a na stranici za prijavu piše šta nedostaje.

Ostale skripte:

| Komanda | Šta radi |
|---|---|
| `npm run build` | produkcijski build |
| `npm run start` | pokreće build lokalno |
| `npm run typecheck` | TypeScript provjera |
| `npm run lint` | ESLint |
| `npm run test:db` | testovi baze, RLS-a i SQL funkcija (bez Supabasea i Dockera) |

> Ne pokreći `npm run build` dok radi `npm run dev`, jer dijele folder `.next`. Prvo zaustavi dev server.

## 4. Supabase: projekt, migracije i Auth

### 4.1 Kreiraj projekt

1. Otvori <https://supabase.com>, prijavi se i klikni **New project**.
2. Odaberi ime (npr. `filuza`), jaku **lozinku baze** (sačuvaj je u password manager) i regiju blizu korisnika, npr. **Central EU (Frankfurt)**.
3. Plan **Free** je dovoljan.

### 4.2 Pokreni migracije

**Način A: SQL Editor (najjednostavnije, bez instalacije)**

U Supabase Dashboardu otvori **SQL Editor → New query**. Zalijepi i pokreni (**Run**) fajlove iz `supabase/migrations/` **ovim redom**:

1. `20261225000001_init_schema.sql`: tabele, ograničenja, indeksi.
2. `20261225000002_rls_policies.sql`: Row Level Security.
3. `20261225000003_functions.sql`: zadane kategorije, ponavljanja, statistika.
4. `20261225000004_demo_data.sql`: *opcionalno*, funkcija za demo podatke. Sama po sebi ne upisuje ništa.
5. `20261227000005_balance_and_debts.sql`: ručno stanje i tabela dugova (s RLS-om).

Svaki fajl treba završiti porukom *Success. No rows returned*.

**Način B: Supabase CLI**

```bash
npx supabase login
```

```bash
npx supabase link --project-ref <tvoj-project-ref>
```

```bash
npx supabase db push
```

`project-ref` je dio URL-a projekta (`https://<project-ref>.supabase.co`).

### 4.3 Kopiraj ključeve

**Project Settings → API** (ili **Connect → App Frameworks**):

- **Project URL** ide u `NEXT_PUBLIC_SUPABASE_URL`.
- **anon public** ključ (ili novi **publishable** ključ `sb_publishable_…`) ide u `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

> **Nikad** ne kopiraj `service_role` / `secret` ključ u aplikaciju ni u varijable s prefiksom `NEXT_PUBLIC_`. Aplikaciji taj ključ ne treba.

### 4.4 Podesi Auth (URL-ovi i emailovi)

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:3000` dok razvijaš. Nakon deploya stavi produkcijsku adresu, npr. `https://filuza.vercel.app`.
- **Redirect URLs**: dodaj
  - `http://localhost:3000/**`
  - `https://filuza.vercel.app/**` (tvoja Vercel adresa)
  - kasnije i `https://tvoja-domena.ba/**`

**Authentication → Sign In / Providers → Email**:

- **Confirm email** je uključen po defaultu. Novi korisnik mora kliknuti link iz emaila prije prve prijave.
- Ugrađeni Supabase email servis šalje **samo nekoliko emailova na sat** i namijenjen je testiranju. Za javnu upotrebu podesi vlastiti SMTP: **Authentication → Emails → SMTP Settings**, npr. Resend ili Brevo, koji imaju besplatne planove.

**Authentication → Emails → Templates** (preporučeno). Promijeni link u predlošcima tako da ide na `/auth/confirm`. Tada linkovi rade i kad se otvore u drugom pregledniku ili na drugom uređaju:

| Predložak | Link (zamijeni `{{ .ConfirmationURL }}`) |
|---|---|
| Confirm signup | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard` |
| Reset password | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password` |
| Change email address | `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email_change&next=/settings` |

Primjer za *Reset password*:

```html
<h2>Nova lozinka za Filuzu</h2>
<p>Klikni na link da postaviš novu lozinku:</p>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Postavi novu lozinku</a></p>
```

Ako predloške ne promijeniš, rade i zadani (`?code=…` tok), ali samo u istom pregledniku u kojem je pokrenuta registracija ili reset.

### 4.5 Demo podaci (opcionalno)

Nakon prijave otvori **Postavke → Demo podaci → Učitaj demo podatke**. To dodaje oko 6 mjeseci primjera u tvoj račun, i to samo ako još nemaš transakcija. Drugi korisnici ih ne vide.

## 5. Environment varijable

| Varijabla | Obavezna | Gdje je naći | Napomena |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | da | Supabase → Project Settings → API | javna je, smije u preglednik |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | da | Supabase → Project Settings → API (anon / publishable) | javna je; podatke štiti RLS |
| `NEXT_PUBLIC_SITE_URL` | preporučeno | tvoja adresa | koristi se u linkovima iz emaila |

- Lokalno: `.env.local`. Taj fajl je u `.gitignore` i **ne ide na GitHub**.
- Na Vercelu: **Project → Settings → Environment Variables**.
- `.env.example` sadrži samo nazive varijabli, bez vrijednosti, i smije biti u repozitoriju.

## 6. GitHub

Repozitorij treba biti **privatan**.

1. Na GitHubu napravi novi repozitorij (**Private**). Ako već postoji, preskoči ovaj korak.
2. Prije prvog pusha provjeri da `.env.local` nije među fajlovima za commit:

```bash
git status --ignored | grep env
```

`.env.local` mora biti pod *Ignored files*, a `.env.example` ne.

3. Poveži i pošalji kod:

```bash
git remote add origin https://github.com/<korisnik>/filuza.git
```

```bash
git push -u origin main
```

Ako je ključ ikad greškom objavljen, odmah ga rotiraj u Supabaseu (**Project Settings → API → Roll / Regenerate**). Brisanje commita nije dovoljno.

## 7. Deploy na Vercel

1. Otvori <https://vercel.com>, prijavi se GitHub računom, pa **Add New → Project** i **Import** repozitorija `filuza`.
2. Framework se prepozna sam (Next.js). Build komanda ostaje `next build`.
3. Pod **Environment Variables** dodaj (za *Production* i *Preview*):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` = `https://<ime-projekta>.vercel.app`
4. Klikni **Deploy**.
5. Vrati se u Supabase (**Authentication → URL Configuration**):
   - **Site URL** postavi na Vercel adresu;
   - Vercel adresu dodaj u **Redirect URLs** (`https://<ime-projekta>.vercel.app/**`).

Svaki `git push` na `main` automatski pravi novi produkcijski deploy. Push na drugu granu pravi *Preview* deploy s vlastitom adresom.

> Nakon promjene environment varijabli na Vercelu pokreni **Redeploy**, jer se `NEXT_PUBLIC_` vrijednosti ugrađuju pri buildu.

## 8. Backup baze

Free plan na Supabaseu **nema** backupe koje možeš preuzeti, pa redovno pravi vlastiti dump.
Free projekat se pauzira nakon oko 7 dana bez aktivnosti. Ponovo ga pokreneš klikom na **Restore** u Dashboardu, a podaci ostaju.

**Ručni backup (Supabase CLI, potreban Docker):**

```bash
npx supabase db dump --linked -f backup_schema.sql
```

```bash
npx supabase db dump --linked --data-only -f backup_data.sql
```

**Ručni backup (pg_dump, bez Dockera).** Connection string je u **Connect → Session pooler**, a lozinka je ona iz koraka 4.1:

```bash
pg_dump "postgresql://postgres.<project-ref>:<LOZINKA>@aws-0-<regija>.pooler.supabase.com:5432/postgres" --schema=public --no-owner -f filuza_backup.sql
```

Backup fajlove čuvaj **van repozitorija**, jer sadrže lične podatke. Za vraćanje pokreni dump u SQL Editoru novog projekta ili koristi `psql -f filuza_backup.sql`.
Korisnički računi (`auth` shema) se ne vraćaju ovim dumpom. Za potpunu migraciju pogledaj Supabase dokumentaciju *Migrating within Supabase*.

## 9. Vlastita domena (kasnije)

Arhitektura se ne mijenja. Mijenjaju se samo postavke:

1. Vercel: **Project → Settings → Domains → Add**, npr. `filuza.ba`. Podesi DNS kod registra (A zapis ili CNAME prema uputama koje Vercel prikaže). SSL certifikat se izdaje automatski.
2. Vercel: promijeni `NEXT_PUBLIC_SITE_URL` u `https://filuza.ba` i uradi **Redeploy**.
3. Supabase: postavi **Site URL** na `https://filuza.ba` i dodaj `https://filuza.ba/**` u **Redirect URLs**. Staru Vercel adresu možeš ostaviti.
4. Ako koristiš vlastiti SMTP, verifikuj domenu kod email servisa (SPF/DKIM) da emailovi ne završavaju u spamu.

## 10. Sigurnost: kako je zaštićeno

- **Row Level Security je uključen na svim tabelama** (`profiles`, `user_settings`, `categories`, `transactions`, `budgets`, `recurring_transactions`, `debts`). Pravila dozvoljavaju čitanje i izmjenu samo kad je `user_id = auth.uid()`. Čak i ako neko pozove API direktno s javnim ključem, ne može vidjeti tuđe podatke.
- `user_id` se ne šalje iz preglednika. Baza ga sama postavlja iz prijavljenog korisnika (`default auth.uid()`), a pokušaj upisa tuđeg `user_id` odbija RLS.
- **Kompozitni strani ključevi** sprječavaju povezivanje transakcije s tuđom kategorijom ili kategorijom pogrešnog tipa.
- Anonimni korisnici nemaju nikakav pristup tabelama ni funkcijama.
- Sve izmjene idu preko **Server Actions** sa Zod validacijom. Ista pravila (pozitivan iznos, najviše 2 decimale, datumi, dužine) dodatno su zaštićena `CHECK` ograničenjima u bazi.
- Iznosi su `NUMERIC(12,2)`, ne float, pa nema grešaka zaokruživanja. Zbirovi i statistika računaju se u bazi.
- Zaštita ruta je trostruka: middleware, provjera u layoutu i RLS u bazi.
- `service_role` ključ se ne koristi nigdje u aplikaciji.

## 11. Testovi i provjere

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm run build
```

```bash
npm run test:db
```

`test:db` pokreće sve migracije u ugrađenom PostgreSQL-u (PGlite), uz emulaciju Supabase `auth` sheme i uloga. Ima 58 provjera:

- registracija kreira profil, postavke i kategorije;
- korisnik B ne može čitati, mijenjati ni brisati podatke korisnika A;
- odbijaju se lažni `user_id`, negativni iznosi i duplikati;
- ponavljajuće stavke se ne dupliraju;
- brisanje kategorije premješta transakcije;
- statistika i demo podaci su izolovani po korisniku;
- ručno stanje se računa unaprijed i unazad i ne utiče na druge korisnike;
- dugove vidi i mijenja samo njihov vlasnik.

## 12. Česti problemi

| Problem | Rješenje |
|---|---|
| „Supabase još nije povezan“ na stranici prijave | `.env.local` nedostaje ili je prazan. Popuni ga i restartuj `npm run dev`. |
| Registracija prođe, ali prijava kaže da email nije potvrđen | Klikni link iz emaila. Za lokalno testiranje možeš isključiti **Confirm email** u Supabaseu. |
| Link iz emaila vodi na `/login?error=link` | Link je istekao ili je već iskorišten, ili adresa nije u **Redirect URLs**. Zatraži novi link. |
| Link vodi na `localhost` u produkciji | **Site URL** u Supabaseu i `NEXT_PUBLIC_SITE_URL` na Vercelu nisu ažurirani. |
| „Email rate limit exceeded“ | Ugrađeni Supabase email je ograničen. Podesi vlastiti SMTP (korak 4.4). |
| Ekran pokazuje grešku nakon prijave | Provjeri da su sve migracije pokrenute redom (korak 4.2). |
