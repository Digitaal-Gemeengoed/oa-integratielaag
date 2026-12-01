/**
 * Een tar-archief (ustar), voor de download van de Nextcloud-app: beheerders
 * pakken een app uit met `tar xzf` in de map apps/ of custom_apps/. Alleen
 * gewone bestanden; mappen volgen uit de paden.
 */
const enc = new TextEncoder();

function kop(naam: string, grootte: number, tijd: number): Uint8Array {
  const k = new Uint8Array(512);
  let n = naam;
  let voor = "";
  if (enc.encode(n).length > 100) {
    // ustar: een lang pad in "prefix" (155) en "name" (100), gesplitst op een /.
    const i = n.lastIndexOf("/");
    const splits = i > 0 && enc.encode(n.slice(0, i)).length <= 155 && enc.encode(n.slice(i + 1)).length <= 100 ? i : -1;
    if (splits < 0) throw new Error(`Pad te lang voor tar: ${naam}`);
    voor = n.slice(0, splits);
    n = n.slice(splits + 1);
  }
  const zet = (tekst: string, plek: number, lengte: number) => k.set(enc.encode(tekst).subarray(0, lengte), plek);
  const octaal = (getal: number, lengte: number) => getal.toString(8).padStart(lengte - 1, "0") + "\0";
  zet(n, 0, 100);
  zet(octaal(0o644, 8), 100, 8);
  zet(octaal(0, 8), 108, 8);
  zet(octaal(0, 8), 116, 8);
  zet(octaal(grootte, 12), 124, 12);
  zet(octaal(Math.floor(tijd / 1000), 12), 136, 12);
  zet("        ", 148, 8);
  zet("0", 156, 1);
  zet("ustar\0", 257, 6);
  zet("00", 263, 2);
  zet(voor, 345, 155);
  let som = 0;
  for (const b of k) som += b;
  zet(`${som.toString(8).padStart(6, "0")}\0 `, 148, 8);
  return k;
}

export function maakTar(bestanden: Record<string, Uint8Array>, tijd = Date.now()): Uint8Array {
  const delen: Uint8Array[] = [];
  for (const [naam, data] of Object.entries(bestanden)) {
    delen.push(kop(naam, data.length, tijd), data);
    const rest = (512 - (data.length % 512)) % 512;
    if (rest) delen.push(new Uint8Array(rest));
  }
  delen.push(new Uint8Array(1024));
  const uit = new Uint8Array(delen.reduce((n, d) => n + d.length, 0));
  let p = 0;
  for (const d of delen) {
    uit.set(d, p);
    p += d.length;
  }
  return uit;
}
