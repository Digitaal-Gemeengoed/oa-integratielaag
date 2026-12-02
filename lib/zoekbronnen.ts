/**
 * Een centrale zoekindex van de gemeente (OA-ontwerp woo, fase 3): Apache
 * OpenSearch of Apache Solr. De integratielaag stelt de vraag; de assistent
 * toont de treffers naast die uit het register en van de eigen schijven.
 *
 * Inrichting met OA_ZOEKBRONNEN (JSON, een lijst):
 *
 *   [{ "id": "gemeente", "naam": "Zoekindex gemeente", "soort": "opensearch",
 *      "url": "https://zoek.gemeente.nl", "index": "documenten",
 *      "velden": { "titel": "title", "tekst": "content", "url": "url",
 *                  "identificatie": "oa_identificatie", "gewijzigd": "modified" },
 *      "gebruiker": "oa", "wachtwoordVar": "ZOEK_WACHTWOORD" },
 *    { "id": "archief", "naam": "Archief", "soort": "solr",
 *      "url": "https://solr.gemeente.nl/solr", "kern": "archief", "velden": { … },
 *      "filter": "status:openbaar", "ookZonderIdentificatie": true }]
 *
 * De index is nooit de bron van waarheid (OA-ADR-007):
 *   - een treffer met een identificatie van het register wordt daar bevestigd,
 *     met de rechten van de medewerker; wat het register niet bevestigt, valt weg;
 *   - een treffer zonder identificatie (iets wat niet in het register staat)
 *     toont de assistent alleen als de bron dat toestaat (ookZonderIdentificatie:
 *     een index met alleen openbare stukken, of een die zelf op rechten filtert).
 * Fragmenten uit de index worden ontsmet: alleen <mark> blijft over.
 */
import type { CentraalAntwoord, CentraalTreffer } from "@digitaalgemeengoed/oa-contract";

export interface Zoekbron {
  id: string;
  naam: string;
  soort: "opensearch" | "solr";
  url: string;
  /** OpenSearch: de index (of alias). */
  index?: string;
  /** Solr: de kern (core of collectie). */
  kern?: string;
  velden: { titel: string; tekst?: string; url?: string; identificatie?: string; gewijzigd?: string };
  gebruiker?: string;
  /** De naam van de omgevingsvariabele met het wachtwoord (niet het wachtwoord zelf). */
  wachtwoordVar?: string;
  /** Een vaste beperking: OpenSearch query string, of Solr fq. */
  filter?: string;
  ookZonderIdentificatie?: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const VELD = /^[A-Za-z_][A-Za-z0-9_.@-]{0,100}$/;

/** De bronnen uit de omgeving; een ongeldige bron wordt overgeslagen (en gemeld). */
export function leesZoekbronnen(tekst = process.env.OA_ZOEKBRONNEN ?? ""): { bronnen: Zoekbron[]; fouten: string[] } {
  if (!tekst.trim()) return { bronnen: [], fouten: [] };
  let lijst: unknown;
  try {
    lijst = JSON.parse(tekst);
  } catch {
    return { bronnen: [], fouten: ["OA_ZOEKBRONNEN is geen geldige JSON."] };
  }
  if (!Array.isArray(lijst)) return { bronnen: [], fouten: ["OA_ZOEKBRONNEN moet een lijst zijn."] };
  const bronnen: Zoekbron[] = [];
  const fouten: string[] = [];
  for (const [i, b] of lijst.entries()) {
    const x = b as Partial<Zoekbron>;
    const waar = `bron ${i + 1}${x?.id ? ` (${x.id})` : ""}`;
    if (!x || typeof x.id !== "string" || !/^[a-z0-9-]{1,40}$/.test(x.id)) fouten.push(`${waar}: id ontbreekt of is ongeldig.`);
    else if (x.soort !== "opensearch" && x.soort !== "solr") fouten.push(`${waar}: soort is opensearch of solr.`);
    else if (typeof x.url !== "string" || !/^https?:\/\/[^\s]+$/.test(x.url)) fouten.push(`${waar}: url ontbreekt of is ongeldig.`);
    else if (x.soort === "opensearch" && !(typeof x.index === "string" && /^[a-z0-9._*,-]{1,100}$/.test(x.index))) fouten.push(`${waar}: index ontbreekt.`);
    else if (x.soort === "solr" && !(typeof x.kern === "string" && /^[A-Za-z0-9._-]{1,100}$/.test(x.kern))) fouten.push(`${waar}: kern ontbreekt.`);
    else if (!x.velden || !VELD.test(x.velden.titel ?? "") || Object.values(x.velden).some((v) => typeof v !== "string" || !VELD.test(v))) fouten.push(`${waar}: velden zijn ongeldig.`);
    else bronnen.push({ ...(x as Zoekbron), naam: typeof x.naam === "string" && x.naam ? x.naam : x.id, url: x.url.replace(/\/$/, "") });
  }
  return { bronnen, fouten };
}

/** Alleen tekst en <mark>: de rest van de html uit een index gaat eruit. */
export function ontsmet(fragment: string): string {
  const zonder = fragment.replace(/<(?!\/?mark>)[^>]*>/gi, "");
  const esc = zonder.replace(/&(?![a-z]+;|#\d+;)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  return esc.replace(/&lt;(\/?)mark&gt;/gi, "<$1mark>").slice(0, 600);
}

const waarde = (bron: Record<string, unknown>, veld?: string): string | null => {
  if (!veld) return null;
  let v: unknown = bron;
  for (const d of veld.split(".")) v = v && typeof v === "object" ? (v as Record<string, unknown>)[d] : undefined;
  if (Array.isArray(v)) v = v[0];
  return v === undefined || v === null ? null : String(v);
};

function kop(b: Zoekbron): Record<string, string> {
  const h: Record<string, string> = { accept: "application/json" };
  const ww = b.wachtwoordVar ? process.env[b.wachtwoordVar] : undefined;
  if (b.gebruiker && ww) h.authorization = `Basic ${Buffer.from(`${b.gebruiker}:${ww}`).toString("base64")}`;
  return h;
}

async function vraagOpenSearch(b: Zoekbron, tekst: string, aantal: number, doeFetch: typeof fetch): Promise<Omit<CentraalTreffer, "bron" | "bronNaam">[]> {
  const v = b.velden;
  const must: unknown[] = [{ multi_match: { query: tekst, fields: [`${v.titel}^3`, ...(v.tekst ? [v.tekst] : [])] } }];
  if (b.filter) must.push({ query_string: { query: b.filter } });
  const r = await doeFetch(`${b.url}/${encodeURIComponent(b.index!)}/_search`, {
    method: "POST",
    headers: { ...kop(b), "content-type": "application/json" },
    body: JSON.stringify({
      size: aantal,
      query: { bool: { must } },
      ...(v.tekst ? { highlight: { encoder: "html", pre_tags: ["<mark>"], post_tags: ["</mark>"], fields: { [v.tekst]: { fragment_size: 160, number_of_fragments: 1 } } } } : {}),
      _source: Object.values(v),
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`OpenSearch antwoordde ${r.status}`);
  const j = (await r.json()) as { hits?: { hits?: { _id: string; _score: number; _source?: Record<string, unknown>; highlight?: Record<string, string[]> }[] } };
  return (j.hits?.hits ?? []).map((h) => ({
    titel: waarde(h._source ?? {}, v.titel) ?? h._id,
    url: waarde(h._source ?? {}, v.url),
    fragment: v.tekst ? (h.highlight?.[v.tekst]?.[0] ?? null) : null,
    identificatie: waarde(h._source ?? {}, v.identificatie),
    gewijzigd: waarde(h._source ?? {}, v.gewijzigd),
    score: h._score ?? 0,
  }));
}

async function vraagSolr(b: Zoekbron, tekst: string, aantal: number, doeFetch: typeof fetch): Promise<Omit<CentraalTreffer, "bron" | "bronNaam">[]> {
  const v = b.velden;
  const p = new URLSearchParams({ q: tekst, defType: "edismax", qf: [`${v.titel}^3`, ...(v.tekst ? [v.tekst] : [])].join(" "), rows: String(aantal), fl: [...new Set([...Object.values(v), "id", "score"])].join(","), wt: "json" });
  if (b.filter) p.set("fq", b.filter);
  if (v.tekst) {
    p.set("hl", "true");
    p.set("hl.fl", v.tekst);
    p.set("hl.simple.pre", "<mark>");
    p.set("hl.simple.post", "</mark>");
    p.set("hl.fragsize", "160");
  }
  const r = await doeFetch(`${b.url}/${encodeURIComponent(b.kern!)}/select?${p}`, { headers: kop(b), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`Solr antwoordde ${r.status}`);
  const j = (await r.json()) as { response?: { docs?: Record<string, unknown>[] }; highlighting?: Record<string, Record<string, string[]>> };
  return (j.response?.docs ?? []).map((d) => ({
    titel: waarde(d, v.titel) ?? String(d.id ?? ""),
    url: waarde(d, v.url),
    fragment: v.tekst ? (j.highlighting?.[String(d.id)]?.[v.tekst]?.[0] ?? null) : null,
    identificatie: waarde(d, v.identificatie),
    gewijzigd: waarde(d, v.gewijzigd),
    score: Number(d.score ?? 0),
  }));
}

/**
 * Alle bronnen tegelijk; een bron die faalt, houdt de rest niet tegen.
 * `bevestig` zegt per identificatie of het register die medewerker het stuk laat zien.
 */
export async function zoekCentraal(
  bronnen: Zoekbron[],
  tekst: string,
  aantal: number,
  bevestig: (identificaties: string[]) => Promise<Set<string>>,
  doeFetch: typeof fetch = fetch,
): Promise<CentraalAntwoord> {
  const per = await Promise.all(
    bronnen.map(async (b) => {
      try {
        const ruw = b.soort === "opensearch" ? await vraagOpenSearch(b, tekst, aantal, doeFetch) : await vraagSolr(b, tekst, aantal, doeFetch);
        return { b, ruw };
      } catch (e) {
        return { b, ruw: [], fout: (e as Error).name === "TimeoutError" ? "De bron antwoordde niet op tijd." : (e as Error).message };
      }
    }),
  );
  const ids = [...new Set(per.flatMap((x) => x.ruw.map((t) => t.identificatie).filter((i): i is string => !!i && UUID.test(i))))];
  const bevestigd = ids.length ? await bevestig(ids) : new Set<string>();
  const treffers: CentraalTreffer[] = [];
  const overzicht: CentraalAntwoord["bronnen"] = [];
  for (const { b, ruw, fout } of per) {
    const max = Math.max(...ruw.map((t) => t.score), 1);
    const goed = ruw
      .map((t) => ({ ...t, identificatie: t.identificatie && UUID.test(t.identificatie) ? t.identificatie : null }))
      .filter((t) => (t.identificatie ? bevestigd.has(t.identificatie) : !!b.ookZonderIdentificatie))
      .map((t) => ({
        bron: b.id,
        bronNaam: b.naam,
        titel: t.titel.slice(0, 300),
        url: t.url && /^https?:\/\//.test(t.url) ? t.url : null,
        fragment: t.fragment ? ontsmet(t.fragment) : null,
        identificatie: t.identificatie,
        gewijzigd: t.gewijzigd,
        // Scores van verschillende bronnen zijn niet te vergelijken: per bron naar 0-1.
        score: Math.round((t.score / max) * 1000) / 1000,
      }));
    treffers.push(...goed);
    overzicht.push({ id: b.id, naam: b.naam, aantal: goed.length, ...(fout ? { fout } : {}) });
  }
  treffers.sort((a, b) => b.score - a.score);
  return { treffers: treffers.slice(0, aantal), bronnen: overzicht };
}
