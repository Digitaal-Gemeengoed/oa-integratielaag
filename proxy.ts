import { NextResponse, type NextRequest } from "next/server";
import { config as instellingen } from "./lib/config";

/**
 * /verkenner in een iframe van een samenwerkomgeving (Nextcloud, SharePoint):
 * alleen de adressen uit OA_SAMENWERK, gelezen tijdens het draaien (niet bij
 * het bouwen), zodat een gemeente haar eigen Nextcloud kan toevoegen.
 */
export function proxy(_req: NextRequest) {
  const r = NextResponse.next();
  r.headers.set("Content-Security-Policy", ["frame-ancestors 'self'", ...instellingen.samenwerkAdressen()].join(" "));
  return r;
}

export const config = { matcher: ["/verkenner", "/verkenner/:pad*"] };
