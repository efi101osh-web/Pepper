/**
 * Where a link should scroll to when the visitor is already at its address:
 * a section's id, or "" for the top of the page. Null when it leads elsewhere.
 */
export function repeatTarget(linkAddress: string, currentAddress: string): string | null {
  const link = new URL(linkAddress);
  if (link.href !== new URL(currentAddress).href) return null;
  return decodeURIComponent(link.hash.slice(1));
}
