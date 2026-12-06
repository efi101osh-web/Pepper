/**
 * The visitor's address, for rate limiting. Netlify sets its own header on every
 * request; a visitor can put anything in x-forwarded-for, so it is a fallback.
 */
export function clientIp(headers: Pick<Headers, "get">): string {
  const netlify = headers.get("x-nf-client-connection-ip")?.trim();
  if (netlify) return netlify;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}
