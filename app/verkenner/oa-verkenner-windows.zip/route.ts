import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { strToU8, unzipSync, zipSync, type Zippable } from "fflate";
import { eigenAdres } from "../../../lib/adres";

export const dynamic = "force-dynamic";

/**
 * /verkenner/oa-verkenner-windows.zip: de Office Assistent naast de Windows
 * Verkenner (een eigen venster met rechtermuismenu), met het adres van deze
 * omgeving erin (instellingen.json). Het venster opent het paneel op dat adres
 * en antwoordt alleen aan pagina's van dat adres.
 */
export async function GET(req: NextRequest) {
  let basis: Uint8Array;
  try {
    basis = await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public", "verkenner", "oa-verkenner-windows-basis.zip"));
  } catch {
    return Response.json({ fout: "niet-gevonden", melding: "De verkenner voor Windows is niet meegebouwd." }, { status: 404 });
  }
  const bestanden = unzipSync(basis);
  const versie = new TextDecoder().decode(bestanden["oa-verkenner-windows/versie.txt"] ?? new Uint8Array()).trim().replace(/[^0-9.]/g, "") || "onbekend";
  const uit: Zippable = { ...bestanden };
  uit["oa-verkenner-windows/instellingen.json"] = strToU8(JSON.stringify({ basis: eigenAdres(req) }, null, 2));
  const zip = zipSync(uit, { level: 9 });
  return new Response(new Uint8Array(zip), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="oa-verkenner-windows-${versie}.zip"`,
      "cache-control": "no-store",
    },
  });
}
