import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { eigenAdres } from "../../../lib/adres";

export const dynamic = "force-dynamic";

/**
 * /verkenner/oa-verkenner.zip: de Office Assistent voor de verkenner (Nemo op
 * Linux), met het adres van deze omgeving erin (instellingen.json). Het
 * assistentvenster opent het paneel op dat adres en antwoordt alleen aan
 * pagina's van dat adres.
 */
export async function GET(req: NextRequest) {
  let basis: Uint8Array;
  try {
    basis = await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public", "verkenner", "oa-verkenner-basis.zip"));
  } catch {
    return Response.json({ fout: "niet-gevonden", melding: "De verkenner is niet meegebouwd." }, { status: 404 });
  }
  const bestanden = unzipSync(basis);
  const versie = new TextDecoder().decode(bestanden["oa-verkenner/versie.txt"] ?? new Uint8Array()).trim().replace(/[^0-9.]/g, "") || "onbekend";
  const uit: Zippable = {};
  for (const [naam, data] of Object.entries(bestanden)) {
    // Scripts uitvoerbaar (unix-rechten in de zip).
    uit[naam] = naam.endsWith(".sh") ? [data, { os: 3, attrs: 0o100755 << 16 }] : data;
  }
  uit["oa-verkenner/instellingen.json"] = strToU8(JSON.stringify({ basis: eigenAdres(req) }, null, 2));
  const zip = zipSync(uit, { level: 9 });
  return new Response(new Uint8Array(zip), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="oa-verkenner-${versie}.zip"`,
      "cache-control": "no-store",
    },
  });
}
