/**
 * De twee ingangen, als witte lijst. Wat hier niet staat, bestaat niet.
 *
 * Lezend: committen nooit. Gaat naar de Object Service (alleen GET) of naar
 * de assistent-services.
 * Vastleggen: elke aanroep levert in het platform een gebeurtenis op.
 */
export interface Route {
  methode: "GET" | "POST" | "PUT";
  patroon: RegExp;
  doel: "platform" | "diensten" | "zelf" | "zoekbronnen" | "samenwerken";
  /** Pad bij het doel, uit de delen van het patroon. */
  pad: (m: RegExpMatchArray) => string;
  rol?: "medewerker" | "beheerder" | "vrijgever";
  /** De querystring gaat mee naar het doel. */
  metQuery?: boolean;
}

const ID = "([0-9a-fA-F-]{36})";
const NAAM = "([a-z][a-z0-9-]{1,60})";

export const LEZEND: Route[] = [
  { methode: "GET", patroon: /^wie-ben-ik$/, doel: "zelf", pad: () => "" },
  // Samen bewerken (RTC 0.1): een kort geldig kaartje voor de samenwerkdienst.
  { methode: "POST", patroon: /^samenwerken\/kaartje$/, doel: "samenwerken", pad: () => "" },
  { methode: "GET", patroon: /^objecttypen$/, doel: "platform", pad: () => "/objecttypen" },
  // Met ?versie=n: de versie waarmee een stuk is vastgelegd (een gemeente kan intussen een nieuwer metadatamodel hebben).
  { methode: "GET", patroon: new RegExp(`^objecttypen/${NAAM}$`), doel: "platform", pad: (m) => `/objecttypen/${m[1]}`, metQuery: true },
  { methode: "GET", patroon: new RegExp(`^objecten/${ID}$`), doel: "platform", pad: (m) => `/objecten/${m[1]}` },
  { methode: "GET", patroon: new RegExp(`^objecten/${ID}/gebeurtenissen$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/gebeurtenissen` },
  { methode: "GET", patroon: new RegExp(`^objecten/${ID}/onderdelen$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/onderdelen` },
  // Procedures (Woo-verzoek), taken en werkgroepen (OA-ontwerp woo).
  { methode: "GET", patroon: /^procedures$/, doel: "platform", pad: () => "/procedures", metQuery: true },
  { methode: "GET", patroon: new RegExp(`^procedures/${ID}$`), doel: "platform", pad: (m) => `/procedures/${m[1]}` },
  { methode: "GET", patroon: new RegExp(`^objecten/${ID}/procedure$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/procedure` },
  { methode: "GET", patroon: /^taken$/, doel: "platform", pad: () => "/taken", metQuery: true },
  { methode: "GET", patroon: /^werkgroepen$/, doel: "platform", pad: () => "/werkgroepen" },
  { methode: "GET", patroon: /^medewerkers$/, doel: "platform", pad: () => "/medewerkers" },
  { methode: "GET", patroon: new RegExp(`^procedures/${ID}/zoekslagen$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/zoekslagen` },
  // Woo, fase 2: de stukken van het dossier met hun beoordeling, en de inventarislijst (?formaat=csv|html).
  { methode: "GET", patroon: new RegExp(`^procedures/${ID}/stukken$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/stukken` },
  { methode: "GET", patroon: new RegExp(`^procedures/${ID}/inventaris$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/inventaris`, metQuery: true },
  { methode: "GET", patroon: new RegExp(`^objecten/${ID}/pii$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii` },
  {
    methode: "GET",
    patroon: new RegExp(`^objecten/${ID}/versies/([0-9]{1,6})/inhoud$`),
    doel: "platform",
    pad: (m) => `/objecten/${m[1]}/versies/${m[2]}/inhoud`,
  },
  {
    methode: "GET",
    patroon: new RegExp(`^objecten/${ID}/versies/([0-9]{1,6})/weergaven/(html|tekst|pdf)$`),
    doel: "platform",
    pad: (m) => `/objecten/${m[1]}/versies/${m[2]}/weergaven/${m[3]}`,
    // ?soort=geanonimiseerd: de geanonimiseerde weergave
    metQuery: true,
  },
  { methode: "POST", patroon: /^toegankelijkheid$/, doel: "diensten", pad: () => "/toegankelijkheid" },
  { methode: "POST", patroon: /^anonimiseren$/, doel: "diensten", pad: () => "/anonimiseren" },
  { methode: "POST", patroon: /^anonimiseren\/toepassen$/, doel: "diensten", pad: () => "/anonimiseren/toepassen" },
  { methode: "GET", patroon: /^zoeken$/, doel: "platform", pad: () => "/zoeken", metQuery: true },
  // De centrale zoekindex van de gemeente (OpenSearch, Solr; OA_ZOEKBRONNEN), bevestigd in het register.
  { methode: "GET", patroon: /^zoeken\/centraal$/, doel: "zoekbronnen", pad: () => "" },
  { methode: "GET", patroon: /^classificatie$/, doel: "platform", pad: () => "/classificatie", metQuery: true },
  // Hoe andere stukken in dezelfde zaak of hetzelfde dossier zijn geclassificeerd: klassen en aantallen.
  { methode: "GET", patroon: new RegExp(`^objecten/${ID}/zaakclassificatie$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/zaakclassificatie` },
  // ?object=… (de voorstellen bij een stuk) of zonder: de open voorstellen, alleen voor een vrijgever (het platform toetst).
  { methode: "GET", patroon: /^voorstellen$/, doel: "platform", pad: () => "/voorstellen", metQuery: true },
  { methode: "GET", patroon: new RegExp(`^voorstellen/${ID}/weergave$`), doel: "platform", pad: (m) => `/voorstellen/${m[1]}/weergave` },
];

export const VASTLEGGEND: Route[] = [
  { methode: "POST", patroon: /^objecten$/, doel: "platform", pad: () => "/objecten" },
  { methode: "PUT", patroon: new RegExp(`^objecten/${ID}/metadata$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/metadata` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/versies$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/versies` },
  { methode: "PUT", patroon: new RegExp(`^objecten/${ID}/aard$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/aard` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii` },
  // Inzien legt een gebeurtenis vast; daarom achter de vastleggende ingang.
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii/onthul$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii/onthul` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii/vernietig$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii/vernietig`, rol: "beheerder" },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii/vervallen$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii/vervallen` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii/categorie$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii/categorie` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii/bevestig$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii/bevestig` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/pii/terugzetten$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/pii/terugzetten` },
  {
    methode: "POST",
    patroon: new RegExp(`^objecten/${ID}/versies/([0-9]{1,6})/terugzetten$`),
    doel: "platform",
    pad: (m) => `/objecten/${m[1]}/versies/${m[2]}/terugzetten`,
  },
  {
    methode: "POST",
    patroon: new RegExp(`^objecten/${ID}/versies/([0-9]{1,6})/anonimisering$`),
    doel: "platform",
    pad: (m) => `/objecten/${m[1]}/versies/${m[2]}/anonimisering`,
  },
  { methode: "POST", patroon: /^objecttypen$/, doel: "platform", pad: () => "/objecttypen", rol: "beheerder" },
  { methode: "PUT", patroon: new RegExp(`^objecten/${ID}/classificatie$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/classificatie` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/voorstellen$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/voorstellen` },
  { methode: "POST", patroon: new RegExp(`^voorstellen/${ID}/beoordeling$`), doel: "platform", pad: (m) => `/voorstellen/${m[1]}/beoordeling`, rol: "vrijgever" },
  {
    methode: "POST",
    patroon: new RegExp(`^objecten/${ID}/onleesbaar$`),
    doel: "platform",
    pad: (m) => `/objecten/${m[1]}/onleesbaar`,
    rol: "beheerder",
  },
  // Een persoonlijk stuk vernietigen (de maker; het platform toetst dat het persoonlijk is en van jou).
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/vernietigen$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/vernietigen` },
  {
    methode: "POST",
    patroon: new RegExp(`^objecten/${ID}/versies/([0-9]{1,6})/vernietigen$`),
    doel: "platform",
    pad: (m) => `/objecten/${m[1]}/versies/${m[2]}/vernietigen`,
  },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/legal-hold$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/legal-hold`, rol: "beheerder" },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/onderdeel-van$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/onderdeel-van` },
  { methode: "POST", patroon: /^procedures$/, doel: "platform", pad: () => "/procedures" },
  {
    methode: "POST",
    patroon: new RegExp(`^procedures/${ID}/(stap|verdagen|opschorten|hervatten|besluit|afronden|wijzigen)$`),
    doel: "platform",
    pad: (m) => `/procedures/${m[1]}/${m[2]}`,
  },
  { methode: "POST", patroon: /^taken$/, doel: "platform", pad: () => "/taken" },
  { methode: "POST", patroon: new RegExp(`^taken/${ID}$`), doel: "platform", pad: (m) => `/taken/${m[1]}` },
  // Woo, fase 3: stukken van elders opnemen (verwijzing naar een vaste versie), intrekken, toch opnemen; de zoekslag.
  { methode: "POST", patroon: new RegExp(`^procedures/${ID}/verwijzingen$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/verwijzingen` },
  { methode: "POST", patroon: new RegExp(`^procedures/${ID}/verwijzingen/${ID}/(intrekken|opnemen)$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/verwijzingen/${m[2]}/${m[3]}` },
  { methode: "POST", patroon: new RegExp(`^procedures/${ID}/zoekslagen$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/zoekslagen` },
  { methode: "PUT", patroon: new RegExp(`^procedures/${ID}/stukken/${ID}$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/stukken/${m[2]}` },
  { methode: "POST", patroon: new RegExp(`^procedures/${ID}/stukken/${ID}/bevestigen$`), doel: "platform", pad: (m) => `/procedures/${m[1]}/stukken/${m[2]}/bevestigen` },
  { methode: "POST", patroon: new RegExp(`^objecten/${ID}/classificatie/volgen$`), doel: "platform", pad: (m) => `/objecten/${m[1]}/classificatie/volgen` },
];

export function zoek(lijst: Route[], methode: string, pad: string): { route: Route; m: RegExpMatchArray } | null {
  for (const route of lijst) {
    if (route.methode !== methode) continue;
    const m = pad.match(route.patroon);
    if (m) return { route, m };
  }
  return null;
}
