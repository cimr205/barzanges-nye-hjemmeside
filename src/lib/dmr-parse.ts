// Parser for Motorstyrelsens statistikudtræk (ESStatistikListeModtag.xml).
// Ren logik uden afhængigheder, så den kan testes med `node --test` og bruges af importjobbet.
// Vi gemmer kun tekniske oplysninger om køretøjet. Ingen ejer-, CVR- eller stelnummeroplysninger.

export type DmrVehicle = {
  plate: string;
  kind: string; // Personbil, Varebil, Lastbil, Bus
  make: string;
  model: string;
  variant: string | null;
  typeName: string | null;
  engineCode: string | null;
  fuel: string | null;
  kw: number | null;
  ccm: number | null;
  modelYear: number | null;
  firstRegistration: string | null; // YYYY-MM-DD
};

export const KINDS = new Set(["Personbil", "Varebil", "Lastbil", "Bus"]);

const RECORD_END = "</ns:Statistik>";

function tag(rec: string, name: string, from = 0): string | null {
  const open = `<ns:${name}>`;
  const i = rec.indexOf(open, from);
  if (i < 0) return null;
  const j = rec.indexOf(`</ns:${name}>`, i);
  if (j < 0) return null;
  return decodeXml(rec.slice(i + open.length, j).trim()) || null;
}

function decodeXml(s: string): string {
  return s.includes("&")
    ? s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&")
    : s;
}

/** Primært drivmiddel: den DrivmiddelStruktur der har DrivmiddelPrimaer=true, ellers den første. */
function primaryFuel(rec: string): string | null {
  let first: string | null = null;
  let pos = 0;
  for (;;) {
    const i = rec.indexOf("<ns:DrivmiddelStruktur>", pos);
    if (i < 0) break;
    const j = rec.indexOf("</ns:DrivmiddelStruktur>", i);
    if (j < 0) break;
    const block = rec.slice(i, j);
    const name = tag(block, "DrivkraftTypeNavn");
    if (first === null) first = name;
    if (tag(block, "KoeretoejMotorDrivmiddelPrimaer") === "true") return name;
    pos = j;
  }
  return first;
}

const num = (s: string | null) => {
  if (s === null) return null;
  const n = Number(s);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** "*CHY??????*" (VW-skrivemåde) → "CHY". Tomme/meningsløse koder → null. */
export function cleanEngineCode(raw: string | null): string | null {
  if (!raw) return null;
  const c = raw.toUpperCase().replace(/[*?\s]/g, "");
  return /^[A-Z0-9.\-/]{2,20}$/.test(c) && /[A-Z]/.test(c) ? c : null;
}

/** Parser én <ns:Statistik>-post. Returnerer null for afmeldte/irrelevante køretøjer. */
export function parseRecord(rec: string): DmrVehicle | null {
  if (tag(rec, "KoeretoejRegistreringStatus") !== "Registreret") return null;
  const plate = tag(rec, "RegistreringNummerNummer");
  const kind = tag(rec, "KoeretoejArtNavn");
  if (!plate || !kind || !KINDS.has(kind)) return null;
  const make = tag(rec, "KoeretoejMaerkeTypeNavn");
  const model = tag(rec, "KoeretoejModelTypeNavn");
  if (!make || !model) return null;
  const ccmRaw = num(tag(rec, "KoeretoejMotorSlagVolumen"));
  const kwRaw = num(tag(rec, "KoeretoejMotorStoersteEffekt"));
  const first = tag(rec, "KoeretoejOplysningFoersteRegistreringDato");
  return {
    plate: plate.toUpperCase(),
    kind,
    make,
    model,
    variant: tag(rec, "KoeretoejVariantTypeNavn"),
    typeName: tag(rec, "KoeretoejTypeTypeNavn"),
    engineCode: cleanEngineCode(tag(rec, "KoeretoejMotorMaerkning")),
    fuel: primaryFuel(rec),
    kw: kwRaw === null ? null : Math.round(kwRaw),
    ccm: ccmRaw === null ? null : Math.round(ccmRaw),
    modelYear: num(tag(rec, "KoeretoejOplysningModelAar")),
    firstRegistration: first ? first.slice(0, 10) : null,
  };
}

/**
 * Deler en strøm af XML-tekst op i poster. Kald push() med hver bid og end() til sidst.
 * Holder kun den ufærdige rest i hukommelsen.
 */
export class RecordSplitter {
  private buf = "";
  private onRecord: (rec: string) => void;
  constructor(onRecord: (rec: string) => void) {
    this.onRecord = onRecord;
  }
  push(chunk: string) {
    this.buf += chunk;
    let start = 0;
    for (;;) {
      const end = this.buf.indexOf(RECORD_END, start);
      if (end < 0) break;
      const s = this.buf.lastIndexOf("<ns:Statistik>", end);
      if (s >= start) this.onRecord(this.buf.slice(s, end + RECORD_END.length));
      start = end + RECORD_END.length;
    }
    this.buf = this.buf.slice(start);
  }
  /** Antal tegn der venter på at blive en hel post (bruges til at fange fejl i formatet). */
  get pending() {
    return this.buf.length;
  }
}
