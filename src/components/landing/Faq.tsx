import { Accordion } from "@/components/ui/Accordion";

const ITEMS = [
  {
    q: "Da li je Filuza besplatna?",
    a: "Da, možeš besplatno kreirati račun i odmah početi pratiti prihode, rashode i budžete.",
  },
  {
    q: "Moraju li moji podaci biti povezani s bankom?",
    a: "Ne. Transakcije unosiš sam, za par sekundi. Ti odlučuješ šta i kada bilježiš.",
  },
  {
    q: "Radi li Filuza na telefonu?",
    a: "Da. Filuza je web aplikacija prilagođena telefonu, tabletu i računaru — bez instalacije.",
  },
  {
    q: "Može li neko drugi vidjeti moje podatke?",
    a: "Ne. Svaki zapis je vezan za tvoj račun, a pravila u samoj bazi podataka dozvoljavaju pristup samo tebi.",
  },
];

export function Faq() {
  return (
    <div className="rounded-card border border-border bg-surface px-5 shadow-card sm:px-7">
      <Accordion items={ITEMS} idPrefix="faq" />
    </div>
  );
}
