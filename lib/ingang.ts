import { NextResponse, type NextRequest } from "next/server";
import { behandel, Weigering } from "./antwoord";
import { naarDiensten, naarPlatform, platformVraag } from "./doorgeven";
import { leesZoekbronnen, zoekCentraal } from "./zoekbronnen";
import { toetsDelegatie, toetsHerkomst, wieBeltEr } from "./identiteit";
import { LEZEND, VASTLEGGEND, zoek } from "./routes";
import { kaartjeVoor } from "./samenwerken";

/** Eén afhandeling voor beide ingangen; de witte lijst bepaalt wat kan. */
export function ingang(soort: "lezend" | "vastleggend") {
  return async (req: NextRequest, ctx: { params: Promise<{ pad: string[] }> }): Promise<Response> =>
    behandel(async () => {
      const { pad } = await ctx.params;
      const gevonden = zoek(soort === "lezend" ? LEZEND : VASTLEGGEND, req.method, pad.join("/"));
      if (!gevonden) throw new Weigering(404, "onbekend", "Deze aanroep bestaat niet.");

      const wie = wieBeltEr(req);
      toetsDelegatie(wie);
      if (req.method !== "GET") toetsHerkomst(req);
      if (gevonden.route.rol && !wie.rollen.includes(gevonden.route.rol)) {
        throw new Weigering(403, "geen-rol", `Hiervoor is de rol ${gevonden.route.rol} nodig.`);
      }

      const doelpad = gevonden.route.pad(gevonden.m) + (gevonden.route.metQuery ? req.nextUrl.search : "");
      switch (gevonden.route.doel) {
        case "zelf":
          return NextResponse.json(wie, { headers: { "cache-control": "no-store" } });
        case "diensten":
          return naarDiensten(req, wie, doelpad);
        case "platform":
          return naarPlatform(req, wie, doelpad);
        case "samenwerken": {
          const verzoek = await req.json().catch(() => ({}));
          const uit = await kaartjeVoor(wie, verzoek, (id) => platformVraag(wie, `/objecten/${id}`));
          return NextResponse.json({ ...uit, adres: process.env.SAMENWERKEN_ADRES ?? "/samenwerken" }, { headers: { "cache-control": "no-store" } });
        }
        case "zoekbronnen": {
          const tekst = (req.nextUrl.searchParams.get("tekst") ?? "").trim().slice(0, 300);
          if (tekst.length < 2) throw new Weigering(400, "verzoek-ongeldig", "Zoek op ten minste twee tekens.");
          const aantal = Math.min(Math.max(Number(req.nextUrl.searchParams.get("aantal")) || 20, 1), 50);
          const { bronnen } = leesZoekbronnen();
          // Bevestigen in het register, met de rechten van de medewerker: wat hij daar niet ziet, valt weg.
          const bevestig = async (ids: string[]) => {
            const ok = await Promise.all(ids.map((id) => platformVraag(wie, `/objecten/${id}`).then((r) => r.ok, () => false)));
            return new Set(ids.filter((_, i) => ok[i]));
          };
          return NextResponse.json(await zoekCentraal(bronnen, tekst, aantal, bevestig), { headers: { "cache-control": "no-store" } });
        }
      }
    });
}
