import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/cart", "/checkout", "/order-confirmed"] },
    sitemap: new URL("/sitemap.xml", siteUrl()).toString(),
  };
}
