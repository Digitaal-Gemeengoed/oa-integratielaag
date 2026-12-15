// Een te groot verzoek krijgt een duidelijke melding (413), niet "niet bereikbaar" (503).
import { test } from "node:test";
import assert from "node:assert/strict";

test("te groot bestand: 413 met de grens in MB", async () => {
  process.env.MAX_INHOUD_BYTES = String(10 * 1024 * 1024);
  process.env.PLATFORM_URL = "http://127.0.0.1:9";
  const { naarPlatform } = await import("../lib/doorgeven.ts");
  const { behandel } = await import("../lib/antwoord.ts");
  const groot = { method: "POST", headers: new Headers({ "content-length": String(36 * 1024 * 1024) }), text: async () => "" };
  const r = await behandel(() => naarPlatform(groot as never, { gemeente: "g", sub: "s", naam: "n", rollen: [] } as never, "/objecten"));
  assert.equal(r.status, 413);
  const j = await r.json();
  assert.equal(j.fout, "inhoud-te-groot");
  assert.match(j.melding, /ongeveer 27 MB\)\. De grens is 10 MB per bestand/);
});
