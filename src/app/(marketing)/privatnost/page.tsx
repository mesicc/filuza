import type { Metadata } from "next";
import { LegalPage, MailLink } from "@/components/landing/LegalPage";
import type { LegalSection } from "@/components/landing/LegalPage";

export const metadata: Metadata = { title: "Politika privatnosti – Filuza" };

const List = ({ items }: { items: string[] }) => (
  <ul className="grid list-disc gap-1.5 pl-5 marker:text-accent">
    {items.map((t) => (
      <li key={t}>{t}</li>
    ))}
  </ul>
);

const SECTIONS: LegalSection[] = [
  {
    title: "Koje podatke prikupljamo",
    body: (
      <>
        <p>Samo one koje sam uneseš:</p>
        <List
          items={[
            "podatke računa: ime i email adresu,",
            "finansijske zapise: transakcije, kategorije, budžete i ponavljajuće stavke,",
            "postavke: valutu, jezik i izgled (svijetla ili tamna tema).",
          ]}
        />
        <p>Ne tražimo pristup bankovnim računima, karticama ni lokaciji.</p>
      </>
    ),
  },
  {
    title: "Gdje se podaci čuvaju",
    body: (
      <>
        <p>
          Podaci se čuvaju u bazi podataka (PostgreSQL) kod pružaoca usluge
          Supabase, a aplikacija se isporučuje preko platforme Vercel. Prijava
          ide preko Supabase Auth; lozinke se čuvaju isključivo kao sigurni
          hash i niko ih ne može pročitati.
        </p>
        <p>
          Svaki zapis u bazi je vezan za tvoj račun, a pravila na nivou baze
          (Row Level Security) osiguravaju da ga može čitati i mijenjati samo
          prijavljeni vlasnik. Zato su ti podaci dostupni na svakom uređaju na
          kojem se prijaviš.
        </p>
      </>
    ),
  },
  {
    title: "Kako koristimo podatke",
    body: (
      <p>
        Podaci služe samo za prikaz tvojih finansija: stanja, grafikona,
        izvještaja, budžeta i obavijesti unutar aplikacije. Ne koristimo ih za
        oglašavanje i ne pravimo profile ponašanja.
      </p>
    ),
  },
  {
    title: "Dijeljenje s trećim stranama",
    body: (
      <p>
        Ne prodajemo i ne dijelimo tvoje podatke. Aplikacija ne učitava alate za
        analitiku, oglase ni društvene mreže, a fontovi se isporučuju s našeg
        servera. Supabase (pohrana i prijava) i Vercel (hosting) obrađuju
        podatke samo u našoj ime, radi rada aplikacije.
      </p>
    ),
  },
  {
    title: "Kolačići",
    body: (
      <>
        <p>
          Ne koristimo kolačiće za praćenje. Koriste se samo kolačići nužni za
          rad aplikacije:
        </p>
        <List
          items={[
            "kolačići sesije (Supabase Auth) koji te drže prijavljenim,",
            "izbor teme (svijetla/tamna), da se stranica odmah prikaže kako treba.",
          ]}
        />
      </>
    ),
  },
  {
    title: "Tvoja prava",
    body: (
      <>
        <p>Nad svojim podacima imaš potpunu kontrolu:</p>
        <List
          items={[
            "uvid i ispravku: ime, email i lozinka se mijenjaju u Postavkama,",
            "brisanje: pojedinačne zapise brišeš u aplikaciji, a za brisanje cijelog računa piši nam na email ispod,",
            "prenosivost: na zahtjev ti šaljemo kopiju svih tvojih podataka.",
          ]}
        />
      </>
    ),
  },
  {
    title: "Sigurnost",
    body: (
      <p>
        Veza je uvijek šifrovana (HTTPS), pristup podacima je ograničen
        pravilima u bazi, a tajni ključevi nikad ne dolaze do preglednika.
        Preporučujemo jaku lozinku i odjavu na dijeljenom računaru.
      </p>
    ),
  },
  {
    title: "Izmjene politike",
    body: (
      <p>
        Ako promijenimo način obrade podataka,
        ažurirat ćemo ovu politiku i obavijestiti te prije nego što izmjene
        stupe na snagu. Za pitanja piši na <MailLink />.
      </p>
    ),
  },
];

export default function Page() {
  return (
    <LegalPage
      title="Politika privatnosti"
      updated="25. 12. 2026."
      intro={
        <p>
          Tvoje finansije su lična stvar. Ova politika objašnjava koje podatke
          Filuza koristi, gdje se čuvaju i kako njima upravljaš.
        </p>
      }
      sections={SECTIONS}
    />
  );
}
