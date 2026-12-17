import { createHmac } from "node:crypto";
import type { WieBenIk } from "@digitaalgemeengoed/oa-contract";
import { Weigering } from "./antwoord";

/**
 * Kaartjes voor de samenwerkdienst (RTC 0.1, oa-samenwerken).
 *
 * De samenwerkdienst praat niet met het platform of met Keycloak. De
 * integratielaag stelt vast wie de medewerker is en wat hij met het object mag,
 * en geeft daarvoor een kort geldig kaartje, ondertekend met de gedeelde
 * sleutel SAMENWERKEN_SLEUTEL. Zelfde vorm als in oa-samenwerken/src/kaartje.ts.
 */
export interface Kaartje {
  o: string;
  g: string;
  s: string;
  n: string;
  r: "schrijven" | "lezen";
  m?: "open" | "exclusief";
  e: number;
}

export const KAARTJE_SECONDEN = 60;

export function maakKaartje(k: Kaartje, sleutel: string): string {
  const lijf = Buffer.from(JSON.stringify(k)).toString("base64url");
  const sig = createHmac("sha256", sleutel).update(lijf).digest().toString("base64url");
  return `${lijf}.${sig}`;
}

export function samenwerkenSleutel(): string {
  const s = process.env.SAMENWERKEN_SLEUTEL ?? "";
  if (s.length < 32) throw new Weigering(503, "samenwerken-uit", "Samen bewerken staat in deze inrichting uit.");
  return s;
}

const ID = /^[0-9a-fA-F-]{36}$/;

/**
 * Het recht op het object, voor de PoC: wie het object mag lezen en medewerker
 * is, mag meeschrijven; een vergrendeld stuk alleen lezen. Het platform blijft
 * de eindcontrole houden: vastleggen gaat gewoon via de vastleggende ingang.
 */
export function rechtUit(object: unknown): "schrijven" | "lezen" {
  const o = (object ?? {}) as { vergrendeld?: unknown; slot?: { vergrendeld?: unknown } };
  return o.vergrendeld === true || o.slot?.vergrendeld === true ? "lezen" : "schrijven";
}

export async function kaartjeVoor(
  wie: WieBenIk,
  verzoek: { object?: unknown; modus?: unknown },
  haalObject: (id: string) => Promise<Response>,
  nu = Date.now(),
): Promise<{ kaartje: string; recht: "schrijven" | "lezen"; geldigTot: number }> {
  const sleutel = samenwerkenSleutel();
  const id = typeof verzoek.object === "string" ? verzoek.object : "";
  if (!ID.test(id)) throw new Weigering(400, "verzoek-ongeldig", "Geef het object (uuid) op.");
  const r = await haalObject(id);
  if (r.status === 404 || r.status === 403) throw new Weigering(404, "niet-gevonden", "Dit object bestaat niet of je mag het niet zien.");
  if (!r.ok) throw new Error(`platform ${r.status}`);
  const recht = rechtUit(await r.json().catch(() => ({})));
  const e = Math.floor(nu / 1000) + KAARTJE_SECONDEN;
  const k: Kaartje = { o: id, g: wie.gemeente, s: wie.sub, n: wie.naam, r: recht, e };
  if (verzoek.modus === "exclusief") k.m = "exclusief";
  return { kaartje: maakKaartje(k, sleutel), recht, geldigTot: e };
}
