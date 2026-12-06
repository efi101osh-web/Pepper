/**
 * The public web address, used for links in search results and shared pages.
 * Set SITE_URL once a custom domain is connected; on Vercel the production
 * address is used automatically until then.
 */
export function siteUrl(): URL {
  const configured = process.env.SITE_URL?.trim();
  if (configured) return new URL(configured);
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return new URL(`https://${vercel}`);
  return new URL("http://localhost:3000");
}
