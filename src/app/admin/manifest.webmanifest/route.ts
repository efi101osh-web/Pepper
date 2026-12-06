import { getPublicSettings } from "@/lib/data/storefront";
import { MANIFEST_ICONS } from "@/lib/config/manifest-icons";

/** The dashboard's own app manifest, so the owner can install it separately from the shop. */
export async function GET(): Promise<Response> {
  const { businessName } = await getPublicSettings();
  return Response.json(
    {
      name: `${businessName} dashboard`,
      short_name: "Dashboard",
      start_url: "/admin",
      scope: "/admin",
      display: "standalone",
      background_color: "#12372a",
      theme_color: "#12372a",
      icons: MANIFEST_ICONS,
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
