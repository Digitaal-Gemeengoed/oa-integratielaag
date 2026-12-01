function nodig(naam: string): string {
  const w = process.env[naam];
  if (!w) throw new Error(`Omgevingsvariabele ${naam} ontbreekt`);
  return w;
}

export const config = {
  /** "oidc" (Keycloak) of "dev" (alleen lokaal: vaste testgebruikers, geen inlog). */
  authModus: () => (process.env.OA_AUTH ?? "oidc") as "oidc" | "dev",
  oidc: {
    issuer: () => nodig("OIDC_ISSUER"),
    clientId: () => nodig("OIDC_CLIENT_ID"),
    clientSecret: () => nodig("OIDC_CLIENT_SECRET"),
    /** Publiek adres van de integratielaag, voor de terugkeer na inloggen. */
    basisUrl: () => nodig("OA_BASIS_URL"),
  },
  platformUrl: () => nodig("PLATFORM_URL"),
  platformSleutel: () => nodig("PLATFORM_DIENSTSLEUTEL"),
  dienstenUrl: () => nodig("DIENSTEN_URL"),
  dienstenSleutel: () => nodig("DIENSTEN_DIENSTSLEUTEL"),
  sessieUren: Number(process.env.OA_SESSIE_UREN ?? 8),
  /**
   * Samenwerkomgevingen die de pagina /verkenner in een iframe mogen tonen
   * (Nextcloud, SharePoint): adressen gescheiden door spaties of komma's, zoals
   * "https://cloud.haarlem.nl https://*.sharepoint.com". Leeg: alleen wij zelf.
   */
  samenwerkAdressen: (): string[] =>
    (process.env.OA_SAMENWERK ?? "")
      .split(/[\s,]+/)
      .map((a) => a.trim().replace(/\/$/, ""))
      .filter((a) => /^https?:\/\/(\*\.)?[a-z0-9.-]+(:\d+)?$/i.test(a)),
};
