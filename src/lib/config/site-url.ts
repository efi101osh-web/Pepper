/**
 * The public web address, used for links in search results and shared pages.
 * Netlify provides it as URL, including a custom domain once one is connected.
 * SITE_URL overrides it.
 */
export function siteUrl(): URL {
  const configured = process.env.SITE_URL?.trim();
  if (configured) return new URL(configured);

  const netlify = process.env.URL?.trim();
  if (netlify && /^https?:\/\//.test(netlify)) {
    const url = new URL(netlify);
    url.protocol = "https:";
    return url;
  }
  return new URL("http://localhost:3000");
}
