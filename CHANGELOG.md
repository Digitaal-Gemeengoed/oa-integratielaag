# Wijzigingen

## 0.22.0 — 2026-12-17

- Samen bewerken (RTC 0.1): `POST /api/lees/samenwerken/kaartje` met `{ object, modus? }` geeft een kort geldig kaartje (60 s) voor de samenwerkdienst (oa-samenwerken), ondertekend met `SAMENWERKEN_SLEUTEL`. Het kaartje noemt object, gemeente, medewerker en recht: wie het object mag lezen en medewerker is, schrijft mee; een vergrendeld stuk alleen lezen. Het antwoord geeft ook het adres van de dienst (`SAMENWERKEN_ADRES`, standaard `/samenwerken`). Zonder sleutel: 503, samen bewerken staat uit.

## 0.21.1 — 2026-12-15

- Een te groot bestand gaf "De assistent kan de server nu niet bereiken" (503). Nu een 413 met de grootte en de grens: *Dit bestand is te groot om vast te leggen (ongeveer 26 MB). De grens is 25 MB per bestand.*
- De grens volgt `MAX_INHOUD_BYTES`, net als het platform (standaard 25 MB per bestand). De ingang hield verzoeken boven 30 MB tegen; met het bestand in base64 en de tekst erbij liepen pdf's vanaf ongeveer 20 MB daar al op vast, ruim onder de grens van het platform.

## 0.21.0 — 2026-12-02

- Centrale zoekindex van de gemeente (`OA_ZOEKBRONNEN`): Apache OpenSearch en Apache Solr, met een veldtoewijzing per bron.
  - Treffers met een identificatie worden in het register bevestigd (met de rechten van de medewerker); treffers zonder alleen als de bron dat toestaat.
  - Fragmenten worden ontsmet, en een bron die faalt, houdt de rest niet tegen.
  - Route: `GET /api/lees/zoeken/centraal`.
- Doorgeven: verwijzingen (opnemen, intrekken, toch opnemen) en zoekslagen.

## 0.20.0 — 2026-12-02

- Doorgeven naar het platform: de stukken van een behandeling, de inventarislijst (csv of html), een beoordeling opslaan en bevestigen. Ook `content-disposition` wordt doorgegeven.

## 0.19.0 — 2026-12-02

- Doorgeven naar het platform: procedures, procedure, objecten/:id/procedure, taken, werkgroepen en medewerkers (lezen); procedures, procedures/:id/:actie, taken en taken/:id (vastleggen). Met de module Workflow (oa-adapters 0.36.0).

## 0.18.0 — 2026-12-01

- **Nextcloud:**
  - De download `/nextcloud/officeassistent.tar.gz`: de app voor Bestanden, met het adres van deze omgeving in `instellingen.json` (`lib/tar.ts`).
  - De versie staat in `versies.json` als `nextcloud` en bij de installeerbare onderdelen.
- **`OA_SAMENWERK`:** de adressen van Nextcloud (en straks SharePoint) die `/verkenner` in een iframe mogen tonen (`frame-ancestors`, gelezen tijdens het draaien in `proxy.ts`). Alle andere pagina's blijven `frame-ancestors 'self'`.

## 0.17.3 — 2026-12-01

- **Verkenner (Windows)**: de download `/verkenner/oa-verkenner-windows.zip` met het adres van deze omgeving in `instellingen.json`. De versie staat in `versies.json` als `verkenner-windows` en bij de installeerbare onderdelen; `verkenner` (Nemo) staat er nu ook los in, voor de downloadpagina.

## 0.17.2 — 2026-12-01

- Routes `objecten/:id/onderdelen` (lezen), `objecten/:id/onderdeel-van` en `objecten/:id/classificatie/volgen` (vastleggen). Ontwerp: `oa-uitrol/docs/ontwerp/aggregaties.md`.
- oa-contract 0.16.2, oa-paneel 0.24.4, oa-adapters 0.30.0 (verkenner 0.6.0; via de werkplaats).

## 0.17.1 — 2026-12-01

- Vastleggende routes `objecten/:id/vernietigen`, `objecten/:id/versies/:n/vernietigen` en `objecten/:id/legal-hold` (de laatste voor informatiebeheer, rol beheerder). Ontwerp: `oa-uitrol/docs/ontwerp/vernietigen.md`.
- oa-contract 0.16.1, oa-paneel 0.24.3, oa-adapters 0.29.0 (verkenner 0.5.0; via de werkplaats).

## 0.17.0 — 2026-12-01

- **Verkenner (Nemo, Linux)**: de pagina `/verkenner` voor het assistentvenster, en de download `/verkenner/oa-verkenner.zip` met het adres van deze omgeving in `instellingen.json` (de scripts blijven uitvoerbaar). De versie staat in `versies.json` als `verkenner` en bij de installeerbare onderdelen.
- oa-adapters 0.25.0, oa-paneel 0.24.2.

## 0.16.0 — 2026-11-26

- **Uitlogbericht van Keycloak** (OpenID Connect Back-Channel Logout) op `POST /api/auth/uitlogbericht`: het `logout_token` wordt gecontroleerd (handtekening, uitgever, ontvanger, uitloggebeurtenis, geen nonce, hooguit tien minuten oud), daarna eindigen alle sessies van die persoon, ook gekoppelde. Zo geldt uitloggen elders, uitschakelen of een ander PPL-niveau (beheerportaal) direct in de Office Assistent, niet pas als de sessie verloopt.

## 0.15.1 — 2026-11-25

- oa-contract 0.16.0.

## 0.15.0 — 2026-11-24

- Proef: de pagina's `/collabora-proef` en `/collabora-extensie` (oa-adapters 0.23.0): Collabora Online met de assistent als extensie erin.

## 0.14.1 — 2026-11-23

- oa-contract 0.15.0, oa-adapters 0.22.0 (LibreOffice-extensie 0.18.0).

## 0.14.0 — 2026-11-23

**De gemeente uit Keycloak Organizations.** Ontwerp: `oa-uitrol/docs/multi-tenant.md`.
- Inloggen vraagt de scope `organization:*`. De identiteit krijgt de thuisgemeente met haar naam en alle gemeenten waar de medewerker bij hoort (`gemeentenUitToken` uit het contract). Zonder organisaties werkt de claim `gemeente` zoals voorheen.
- Hoort een account bij geen gemeente (of bij meer, zonder thuisgemeente), dan een pagina met uitleg in plaats van een fout.
- Na het inloggen meldt de integratielaag de thuisgemeente aan bij het platform (`PUT /gemeente`), zodat een nieuwe gemeente vanzelf klaarstaat.
- Kent Keycloak de scope `organization` nog niet voor de client (VPS 3 nog niet bijgewerkt), dan weigert Keycloak het inloggen met `invalid_scope`. De integratielaag probeert het dan één keer opnieuw zonder die scope; inloggen werkt dan zoals voorheen, met een waarschuwing in het log.
- oa-contract 0.14.0, oa-adapters 0.21.1.

## 0.13.1 — 2026-11-20

- oa-contract 0.13.0. De werkomgevingen en de LibreOffice-extensie (0.17.0) uit oa-adapters 0.21.0.

## 0.13.0 — 2026-11-20

- **Huisstijl van de inrichting.** `/api/huisstijl` geeft de klasse van de huisstijl (`OA_HUISSTIJL_KLASSE`) en `/api/huisstijl/css` de CSS die oa-uitrol heeft opgehaald (`OA_HUISSTIJL_CSS`). Beide openbaar; het paneel gebruikt ze vóór het inloggen. Zonder instelling: het voorbeeldthema en geen CSS.

## 0.12.0 — 2026-11-20

- Inloggen: het inlogscherm van Keycloak opent in het Nederlands, zoals het paneel. De integratielaag geeft `ui_locales` mee; anders volgde Keycloak de taal van de zijbalk in LibreOffice of Word, en die is vaak Engels. `/api/auth/login?taal=en` opent het in het Engels.

## 0.11.3 — 2026-11-20

- oa-contract 0.12.0.

## 0.11.2 — 2026-11-19

- oa-contract 0.11.0.

## 0.11.1 — 2026-11-19

- oa-contract 0.10.0.

## 0.11.0 — 2026-11-19

- Hangt af van oa-contract 0.9.0.
- Nieuwe leesroute `GET /api/lees/objecten/:id/zaakclassificatie` naar het platform.

## 0.10.0 — 2026-11-10

- Routes voor classificeren en wijzigingsvoorstellen: `lees/classificatie`, `lees/voorstellen`, `lees/voorstellen/:id/weergave`, `vastleg/objecten/:id/classificatie`, `vastleg/objecten/:id/voorstellen` en `vastleg/voorstellen/:id/beoordeling` (rol vrijgever).
- De Keycloak-rol **vrijgever** gaat mee naar het platform (`actor.vrijgever`). De testgebruiker *Beheerder, Haarlem* is ook vrijgever.

## 0.9.8 — 2026-11-10

Hangt af van oa-contract 0.7.0 (naam en versie van het metadatamodel).

## 0.9.7 — 2026-11-09

Hangt af van oa-contract 0.6.0; de meting bij bevestigen gaat ongewijzigd door naar het platform.

## 0.9.6 — 2026-11-09

`GET /api/lees/objecttypen/:naam?versie=n`: het paneel haalt het metadatamodel op waarmee een stuk is vastgelegd. De zoekpagina toont titel en categorie via de rollen (ook bij RGBZ of TMLO).

## 0.9.5 — 2026-11-09

Route `POST /api/vastleg/objecten/:id/pii/categorie` (de grondslag van een voorvertoning wijzigen) naar het platform.

## 0.9.4 — 2026-11-09

**Inloggen zonder kale foutmeldingen.** Ging het inloggen mis, dan stond er JSON in de zijbalk of het aanmeldvenster. Nu:

- **Te lang gewacht** op het inlogscherm, of de inloglink al gebruikt (terugknop, tweede tabblad): één keer vanzelf opnieuw inloggen; meestal merk je daar niets van. Lukt dat ook niet, dan de pagina `/inloggen` met uitleg en een knop *Opnieuw inloggen*.
- **Al ingelogd** (terugknop na het inloggen): gewoon door naar waar je heen wilde.
- **Geannuleerd of geweigerd** bij Keycloak, of **Keycloak niet bereikbaar**: dezelfde pagina, met de passende uitleg.
- Een inlogpoging blijft 30 minuten geldig (was 10), gelijk aan Keycloak. Waar je heen wilde, staat ook in een kort cookie, zodat het niet kwijtraakt.
- Was Keycloak één keer onbereikbaar, dan bleef inloggen stuk tot een herstart van de integratielaag. Nu niet meer.
- Verlopen sessies en inlogpogingen worden opgeruimd.

## 0.9.3 — 2026-11-09

- `/versies.json` (openbaar): de versies van het manifest, de extensie en wat op de servers draait, voor de downloadpagina op office.<domein>.
- Het versienummer staat in de bestandsnaam van de downloads: `office-assistent-manifest-0.6.0.0.xml` en `office-assistent-0.11.0.oxt`.

## 0.9.2 — 2026-11-09

Office-manifest 0.6.0.0: knop "Anonimiseer selectie" op het tabblad Assistent en in het rechtermuismenu (Word, Excel ook op een cel, PowerPoint). Opnieuw uploaden.

## 0.9.1 — 2026-11-09

De overzichtspagina toont de versies: wat je zelf installeert (Office-manifest, LibreOffice-extensie; alleen opnieuw als het nummer hoger is) en wat op de servers draait (paneel, adapters, kern, contract, integratielaag, en live van VPS 2 en 3). De manifestversie staat op één plek (`MANIFEST_VERSIE`).

## 0.9.0 — 2026-11-09

- Routes voor anonimiseren in het document: voorvertoningen laten vervallen, bevestigen, terugzetten per gegeven en een versie terugzetten.
- De rol beheerder gaat als informatiebeheer mee naar het platform (beperkte versies lezen).

## 0.8.0 — 2026-11-09

- PPL-niveau uit de Keycloak-rollen `ppl-1`, `ppl-2` en `ppl-3` (de hoogste telt; geen rol is 0). Het niveau gaat mee naar het platform en staat in wie-ben-ik. De dev-gebruikers hebben PPL 1 (medewerker) en PPL 3 (beheerder).
- Routes voor het register van persoonsgegevens: lezen, registreren, inzien, en sleutel vernietigen (alleen beheerder).

## 0.7.1 — 2026-11-09

Routes voor anonimiseren: `POST /api/lees/anonimiseren`, `POST /api/lees/anonimiseren/toepassen`, `POST /api/vastleg/objecten/:id/versies/:n/anonimisering`; de weergave-route geeft `?soort=geanonimiseerd` door. Manifest 0.5.1.0 (Anonimiseren niet meer "volgt").

## 0.7.0 — 2026-11-09

- Manifest 0.5.0.0: een eigen tabblad **Assistent** in Word, Excel en PowerPoint, met Paneel, de modules en Beoordelen. De knoppen werken via een gedeelde runtime (SharedRuntime 1.1: Word vanaf 2205, Excel 2002, PowerPoint 2102, en de webversies). Upload het manifest opnieuw.
- Route `PUT /api/vastleg/objecten/:id/aard` (persoonlijk naar zakelijk).

## 0.6.0 — 2026-11-08

- `/word/manifest.xml` geldt nu voor Word, Excel en PowerPoint (hosts Document, Workbook en Presentation, versie 0.4.0.0). De minimale versie van Office.js controleert het takenvenster per programma. Wie het oude manifest heeft geüpload, uploadt het nieuwe opnieuw.

## 0.5.0 — 2026-11-08

- Collabora: werkbestanden hebben een formaat (docx, ods, odp). Nieuwe voorbeelden: een begroting (ods) en een presentatie (odp), elk met iets voor de assistent. De editor komt per formaat uit de discovery.
- `lib/odf.ts`: rekenbladen en presentaties lezen als secties (`data-oa="blad"` en `"dia"`) en herstellen op een plek (blad hernoemen, titel van een dia, ook zonder titelvak, alternatieve tekst), in content.xml. Route `POST /api/collabora/bestanden/:id/segment`. Het hele bestand vervangen kan voor ods en odp niet.
- Tests (`npm test`): lezen, de regels van oa-services, herstellen, en of LibreOffice de bestanden opent.

## 0.4.0 — 2026-11-08

Leesroute voor weergaven van een versie; `/api/collabora/bestanden/:id/bestand` levert het werkbestand als origineel.

## 0.3.0 — 2026-11-08

- Sessie ook via `Authorization: Bearer`, en `POST /api/auth/koppel` voor een tweede sessiesleutel (Word-invoegtoepassing).
- WOPI-host en werkbestanden voor Collabora Online (`/wopi/files/...`, `/api/collabora/...`).
- `/word/manifest.xml` en `/libreoffice/office-assistent.oxt`, met het adres van de omgeving erin.
- `frame-ancestors`: alleen de eigen pagina's mogen elkaar inbedden; `/word/` ook Word voor het web.

## 0.2.0 — 2026-11-07

Zoeken (`/api/lees/zoeken` en de pagina `/zoeken`), onleesbaar maken voor de rol beheerder, en een sandbox voor uitgeleverde documentinhoud.

## 0.1.0 — 2026-11-07

Fase 1 van het werkende prototype: contract, minimaal platform, integratielaag met twee ingangen, assistentkern, paneel en een demo-werkomgeving met de modules metadateren en toegankelijkheid.
