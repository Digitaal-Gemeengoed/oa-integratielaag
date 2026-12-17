// Kaartjes voor de samenwerkdienst (RTC 0.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const wie = { sub: "ans", naam: "Ans", gemeente: "haarlem", gemeenteNaam: "Gemeente Haarlem", rollen: ["medewerker"], niveau: 1 } as never;
const ID = "3f6e1d2a-0000-4000-8000-000000000001";
const SLEUTEL = "test-sleutel-van-minstens-tweeendertig-tekens";

const lees = (k: string) => {
  const [lijf, sig] = k.split(".");
  assert.equal(sig, createHmac("sha256", SLEUTEL).update(lijf).digest().toString("base64url"));
  return JSON.parse(Buffer.from(lijf, "base64url").toString());
};

test("kaartje: ondertekend, met object, gemeente, medewerker en recht", async () => {
  process.env.SAMENWERKEN_SLEUTEL = SLEUTEL;
  const { kaartjeVoor } = await import("../lib/samenwerken.ts");
  const nu = Date.UTC(2026, 11, 17, 12);
  const uit = await kaartjeVoor(wie, { object: ID, modus: "exclusief" }, async () => Response.json({ id: ID }), nu);
  const k = lees(uit.kaartje);
  assert.deepEqual(k, { o: ID, g: "haarlem", s: "ans", n: "Ans", r: "schrijven", e: nu / 1000 + 60, m: "exclusief" });
  assert.equal(uit.recht, "schrijven");
});

test("kaartje: vergrendeld stuk alleen lezen; onbekend object 404; zonder sleutel 503", async () => {
  process.env.SAMENWERKEN_SLEUTEL = SLEUTEL;
  const { kaartjeVoor } = await import("../lib/samenwerken.ts");
  const { behandel } = await import("../lib/antwoord.ts");
  const uit = await kaartjeVoor(wie, { object: ID }, async () => Response.json({ vergrendeld: true }));
  assert.equal(lees(uit.kaartje).r, "lezen");
  const r404 = await behandel(async () => Response.json(await kaartjeVoor(wie, { object: ID }, async () => new Response("", { status: 404 }))));
  assert.equal(r404.status, 404);
  const r400 = await behandel(async () => Response.json(await kaartjeVoor(wie, { object: "x" }, async () => Response.json({}))));
  assert.equal(r400.status, 400);
  delete process.env.SAMENWERKEN_SLEUTEL;
  const r503 = await behandel(async () => Response.json(await kaartjeVoor(wie, { object: ID }, async () => Response.json({}))));
  assert.equal(r503.status, 503);
});

test("route: POST samenwerken/kaartje staat op de lezende ingang", async () => {
  const { LEZEND, zoek } = await import("../lib/routes.ts");
  const g = zoek(LEZEND, "POST", "samenwerken/kaartje");
  assert.equal(g?.route.doel, "samenwerken");
});
