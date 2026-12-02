// De centrale zoekindex (OpenSearch, Solr): inrichting, vragen, ontsmetten, bevestigen in het register.
import { test } from "node:test";
import assert from "node:assert/strict";
import { leesZoekbronnen, ontsmet, zoekCentraal, type Zoekbron } from "../lib/zoekbronnen.ts";

const A = "11111111-2222-4333-8444-555555555555";
const B = "22222222-2222-4333-8444-555555555555";
const OS: Zoekbron = { id: "gemeente", naam: "Zoekindex gemeente", soort: "opensearch", url: "https://zoek.test", index: "documenten", velden: { titel: "title", tekst: "content", url: "url", identificatie: "meta.oa_id" } };
const SOLR: Zoekbron = { id: "archief", naam: "Archief", soort: "solr", url: "https://solr.test/solr", kern: "archief", velden: { titel: "titel", tekst: "tekst", url: "link" }, filter: "status:openbaar", ookZonderIdentificatie: true };

test("inrichting: geldige bronnen, fouten per bron", () => {
  assert.deepEqual(leesZoekbronnen("").bronnen, []);
  assert.equal(leesZoekbronnen("{").fouten[0], "OA_ZOEKBRONNEN is geen geldige JSON.");
  const r = leesZoekbronnen(JSON.stringify([OS, { ...SOLR, kern: undefined }, { ...OS, id: "x", velden: { titel: "a b" } }]));
  assert.deepEqual(r.bronnen.map((b) => b.id), ["gemeente"]);
  assert.equal(r.fouten.length, 2);
});

test("ontsmetten: alleen tekst en <mark>", () => {
  assert.equal(ontsmet('Het <mark>Houtplein</mark> <img src=x onerror="alert(1)">en <b>meer</b> &amp; 1 < 2'), "Het <mark>Houtplein</mark> en meer &amp; 1 &lt; 2");
});

test("OpenSearch en Solr samen; bevestigen in het register; een kapotte bron houdt de rest niet tegen", async () => {
  const gevraagd: string[] = [];
  const nep = (async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    gevraagd.push(u);
    if (u.startsWith("https://zoek.test/documenten/_search")) {
      const body = JSON.parse(String(init!.body));
      assert.equal(body.query.bool.must[0].multi_match.query, "houtplein");
      return Response.json({ hits: { hits: [
        { _id: "a", _score: 8, _source: { title: "Projectplan", url: "https://dms.test/a", meta: { oa_id: A } }, highlight: { content: ["het <mark>Houtplein</mark>"] } },
        { _id: "b", _score: 4, _source: { title: "Geheim memo", meta: { oa_id: B } } },
        { _id: "c", _score: 2, _source: { title: "Niet in het register", url: "javascript:alert(1)" } },
      ] } });
    }
    if (u.startsWith("https://solr.test/solr/archief/select")) {
      const p = new URL(u).searchParams;
      assert.equal(p.get("fq"), "status:openbaar");
      assert.equal(p.get("defType"), "edismax");
      return Response.json({ response: { docs: [{ id: "s1", titel: "Raadsbesluit 1998", link: "https://archief.test/s1", score: 3 }] }, highlighting: { s1: { tekst: ["<mark>Houtplein</mark> 1998"] } } });
    }
    return new Response("kapot", { status: 500 });
  }) as typeof fetch;
  const kapot: Zoekbron = { ...OS, id: "kapot", naam: "Kapot", url: "https://kapot.test" };
  const r = await zoekCentraal([OS, SOLR, kapot], "houtplein", 10, async (ids) => new Set(ids.filter((i) => i === A)), nep);
  assert.deepEqual(r.treffers.map((t) => [t.bron, t.titel, t.identificatie]), [["gemeente", "Projectplan", A], ["archief", "Raadsbesluit 1998", null]]);
  assert.equal(r.treffers[0]!.fragment, "het <mark>Houtplein</mark>");
  assert.equal(r.treffers[0]!.score, 1);
  assert.deepEqual(r.bronnen, [{ id: "gemeente", naam: "Zoekindex gemeente", aantal: 1 }, { id: "archief", naam: "Archief", aantal: 1 }, { id: "kapot", naam: "Kapot", aantal: 0, fout: "OpenSearch antwoordde 500" }]);
  assert.equal(gevraagd.length, 3);
});
