import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { gzipSync, strToU8, unzipSync } from "fflate";
import { eigenAdres } from "../../../lib/adres";
import { maakTar } from "../../../lib/tar";

export const dynamic = "force-dynamic";

/**
 * /nextcloud/officeassistent.tar.gz: de app Office Assistent voor Nextcloud
 * (33 en nieuwer), met het adres van deze omgeving in instellingen.json. Een
 * beheerder pakt haar uit in apps/ of custom_apps/ en zet haar aan
 * (occ app:enable officeassistent). Zet die Nextcloud daarna ook in
 * OA_SAMENWERK, anders mag zij deze assistent niet in een iframe tonen.
 */
export async function GET(req: NextRequest) {
  let basis: Uint8Array;
  try {
    basis = await readFile(join(/*turbopackIgnore: true*/ process.cwd(), "public", "nextcloud", "officeassistent-basis.zip"));
  } catch {
    return Response.json({ fout: "niet-gevonden", melding: "De Nextcloud-app is niet meegebouwd." }, { status: 404 });
  }
  const bestanden = unzipSync(basis);
  const info = new TextDecoder().decode(bestanden["officeassistent/appinfo/info.xml"] ?? new Uint8Array());
  const versie = /<version>([0-9.]+)<\/version>/.exec(info)?.[1] ?? "onbekend";
  bestanden["officeassistent/instellingen.json"] = strToU8(JSON.stringify({ basis: eigenAdres(req) }, null, 2));
  const tgz = gzipSync(maakTar(bestanden), { level: 9 });
  return new Response(new Uint8Array(tgz), {
    headers: {
      "content-type": "application/gzip",
      "content-disposition": `attachment; filename="officeassistent-${versie}.tar.gz"`,
      "cache-control": "no-store",
    },
  });
}
