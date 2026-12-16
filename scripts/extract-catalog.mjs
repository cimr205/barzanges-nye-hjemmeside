// Parser EMKA Automotive 2026-kataloget (tekst udtrukket fra PDF) til data/catalog.json.
// Brug:
//   swift scripts/pdftext.swift <katalog.pdf> > /tmp/emka.txt
//   node scripts/extract-catalog.mjs /tmp/emka.txt
// Varenumre og specifikationer kommer KUN fra PDF'en. Intet gættes.
import { readFileSync, writeFileSync } from "node:fs";

const txt = readFileSync(process.argv[2], "utf8");
const parts = txt.split(/=== PAGE (\d+) ===\n/).slice(1);
const byPage = {};
for (let i = 0; i < parts.length; i += 2) {
  byPage[+parts[i]] = parts[i + 1].split("\n").map((l) => l.trim()).filter(Boolean);
}

const ART = /^Art\W+no\W+(\d{7})\s+(.+?)\s+(\d+)$/;
const NOISE = /^(PU|PU PU|NEW|www\.emka-oil\.de|Misprints and errors excepted|\d{1,2}|\d{1,2} Misprints and errors excepted|[A-Z &,/-]{6,})$/;

// Forsidetekst og billedpladsholdere der ikke hører til et produkt
const JUNK = /Green Hell|^RECOMMENDATION|^WITH EVERY ENGINE|^OIL CHANGE Page|^Bild fehlt/;

const SECTIONS = [
  { from: 4, to: 17, category: "pc-engine" },
  { from: 18, to: 20, category: "hd-engine" },
  // ATF og gearolie har et rodet layout. Her tages et produkt kun med, når navnet fra overskrifternes
  // rækkefølge OG navnet i beskrivelsen ("X is a ...") er det samme. Resten springes over og listes.
  { from: 22, to: 29, category: "atf", verify: true },
  { from: 30, to: 36, category: "gear", verify: true },
];
// Produkter på side 17 der hører til lastbil-sektionen
const HD_NAMES = /^(EMKA Cargo|Turbo Super|Supergrade BFL|Supergrade LL-X 10W40)/;

// Produktnavne fra indholdsfortegnelsen (side 2-3)
const index = [...byPage[2], ...byPage[3]]
  .map((l) => l.replace(/\s+\d+!*$/, "").replace(/!+$/, "").trim())
  .filter((l) => /\b(\d{1,2}W\d{0,3}|SAE \d+W?|Fluid|ATF|Dexron)\b/.test(l) && !/^(EMKA (Autom|SRC)|AdBlue)/.test(l) && !l.includes("&"));

const norm = (x) => x.toLowerCase().replace(/(\d)w-(\d)/g, "$1w$2").replace(/\s+/g, " ").trim();
const slugify = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const sizeLabel = (s) => s.replace(/Liters?/, "L").replace(/1000l IBC/i, "1000 L IBC");

const products = [];
const problems = [];
const skipped = [];
// "Transmatic ATF Dexron II E" i teksten = "Transmatic Dexron II E" i indekset
const alias = (x) => norm(x).replace(/\batf /g, "").replace(/ sae /g, " ");
function descriptionStart(text, name) {
  const words = text.split(" ");
  const k = name.split(" ").length;
  for (let j = 0; j < words.length; j++) {
    if ((words[j] === "is" || words[j] === "was") && j >= k) {
      for (const len of [k, k + 1]) {
        if (j - len < 0) continue;
        if (alias(words.slice(j - len, j).join(" ")) === alias(name)) return words.slice(0, j - len).join(" ").length + (j - len > 0 ? 1 : 0);
      }
    }
  }
  return -1;
}

function nameInDescription(body) {
  const text = ` ${alias(body)}`;
  let best = null;
  for (const n of index) {
    for (const verb of [" is ", " was "]) {
      const at = text.indexOf(` ${alias(n)}${verb}`);
      // længste navn vinder ved samme position ("multigear mdl 80w90 ls" før "multigear mdl 80w90")
      if (at >= 0 && (!best || at < best.at || (at === best.at && n.length > best.n.length))) best = { n, at };
    }
  }
  return best?.n ?? null;
}

for (const sec of SECTIONS) {
  for (let p = sec.from; p <= sec.to; p++) {
    const lines = byPage[p];
    if (!lines) continue;

    // 1) Del siden i segmenter: tekst efterfulgt af en blok Art.-linjer.
    const segs = [];
    let cur = { text: [], arts: [] };
    let inArts = false;
    for (const l of lines) {
      const a = l.match(ART);
      if (a) {
        cur.arts.push({ artNo: a[1], size: sizeLabel(a[2]), pu: +a[3] });
        inArts = true;
        continue;
      }
      if (NOISE.test(l) || JUNK.test(l)) continue;
      if (inArts) {
        segs.push(cur);
        cur = { text: [], arts: [] };
        inArts = false;
      }
      cur.text.push(l);
    }
    if (cur.arts.length) segs.push(cur);
    // Et segment uden egentlig tekst er resten af det forriges varenumre (sideskift i layoutet)
    for (let k = segs.length - 1; k > 0; k--) {
      if (!segs[k].text.some((l) => l.length > 25 && !/^Misprints/.test(l))) {
        segs[k - 1].arts.push(...segs[k].arts);
        segs.splice(k, 1);
      }
    }

    // 2) Navne: kendte produktnavne i den rækkefølge de først står på siden.
    const pageText = norm(lines.join(" "));
    const found = index
      .map((n) => ({ n, at: pageText.indexOf(norm(n)) }))
      .filter((x) => x.at >= 0)
      .sort((a, b) => a.at - b.at || b.n.length - a.n.length);
    const names = [];
    for (const f of found) {
      if (!names.some((n) => norm(n).includes(norm(f.n)) || norm(f.n).includes(norm(n)))) names.push(f.n);
    }
    if (names.length !== segs.length && !sec.verify) {
      problems.push(`side ${p}: ${segs.length} produkter, ${names.length} navne (${names.join(", ")})`);
    }

    // Navnelinjer (navn og viskositet står ofte på hver sin linje) fjernes fra brødteksten
    const headerLines = new Set();
    for (const n of names) {
      headerLines.add(norm(n));
      const m = n.match(/^(.*?)\s+(\d{1,2}W-?\d{0,3}|\d{2,3})$/);
      if (m) { headerLines.add(norm(m[1])); headerLines.add(norm(m[2])); }
    }

    segs.forEach((s, i) => {
      const name = names[i] ?? `UKENDT side ${p} #${i + 1}`;
      if (sec.verify) {
        const fromDesc = nameInDescription(s.text.join(" ").replace(/(\w)- (\w)/g, "$1$2").replace(/\s+/g, " "));
        if (!fromDesc || alias(fromDesc) !== alias(name)) {
          skipped.push(`side ${p}: ${s.arts[0]?.artNo} (overskrift: ${name}, beskrivelse: ${fromDesc ?? "intet navn"})`);
          return;
        }
      }
      const text = s.text.map((l) => l.replace(/^\d{1,2} (?=[A-Z])/, "")).filter((l) => !headerLines.has(norm(l)) && l !== "Universal" && !/^\d{1,2}W-?\d{0,3}$/.test(l));
      const body = text.join(" ").replace(/(\w)- (\w)/g, "$1$2").replace(/\s+/g, " ").trim();
      const main = body.split(/Manufacturer approvals:|Can be used with:?h?/)[0].trim();
      const isTag = (l) => l && l.length < 90 && !/-$/.test(l) && !/\bis\b/.test(l) && !norm(l).startsWith(norm(name).split(" ")[0]);
      let tagline = isTag(text[0]) ? text[0] : null;
      // Undertitlen kan fortsætte på næste linje (f.eks. "..., " + "specifically for ...")
      if (tagline && isTag(text[1]) && text[1].length < 70 && /^[a-z]/.test(text[1])) tagline = `${tagline} ${text[1]}`;
      let description = tagline && main.startsWith(tagline) ? main.slice(tagline.length).trim() : main;
      if (sec.verify) {
        // Klip beskrivelsen fra sætningen "<navn> is/was ..."; alt før er rester af overskrifter
        const start = descriptionStart(main, name);
        if (start > 0) description = main.slice(start);
        tagline = null;
      }
      if (/^is /.test(description)) description = `${name} ${description}`;
      const grab = (re) => body.match(re)?.[1]?.trim() ?? null;
      const list = (x) => (x ? x.split(/;\s*/).map((y) => y.trim()).filter(Boolean) : []);
      const category =
        sec.category === "pc-engine" && HD_NAMES.test(name) ? "hd-engine" : /^(Syntogear|Emkogear|Multigear|Hypoid)/.test(name) ? "gear" : sec.category;
      products.push({
        slug: slugify(name),
        name,
        category,
        viscosity: name.match(/(\d{1,2}W-?\d{0,3})(?: LS)?$/)?.[1]?.replace("-", "") ?? null,
        page: p,
        tagline,
        description,
        approvals: list(grab(/Manufacturer approvals:(.+?)(?:Can be used with|$)/)),
        specs: list(grab(/Can be used with:?h?(.+)$/)),
        variants: s.arts,
      });
    });
  }
}

// Dubletter (samme navn) og varenumre der optræder to gange
const seen = new Map();
for (const pr of products) {
  if (seen.has(pr.slug)) problems.push(`dublet: ${pr.name}`);
  seen.set(pr.slug, pr);
}
const arts = products.flatMap((pr) => pr.variants.map((v) => v.artNo));
const dupArts = arts.filter((a, i) => arts.indexOf(a) !== i);
if (dupArts.length) problems.push(`varenumre to gange: ${dupArts.join(", ")}`);

writeFileSync(new URL("../data/catalog.json", import.meta.url), JSON.stringify(products, null, 2) + "\n");
console.log(`${products.length} produkter, ${arts.length} varenumre`);
for (const x of problems) console.log("PROBLEM:", x);
for (const x of skipped) console.log("SPRUNGET OVER (kan ikke bekræftes automatisk):", x);
if (problems.length) process.exitCode = 1;
