import type { MetadataRoute } from "next";
import { getPublicSettings } from "@/lib/data/storefront";
import { MANIFEST_ICONS } from "@/lib/config/manifest-icons";

/** Lets customers add the shop to their phone's home screen. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { businessName, description } = await getPublicSettings();
  return {
    name: businessName,
    short_name: businessName,
    description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#12372a",
    theme_color: "#12372a",
    icons: MANIFEST_ICONS,
  };
}
