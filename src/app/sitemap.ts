import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/config/site-url";
import { getActiveProducts } from "@/lib/data/storefront";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const products = await getActiveProducts();
  return [
    { url: new URL("/", base).toString() },
    { url: new URL("/products", base).toString() },
    ...products.map((product) => ({
      url: new URL(`/products/${product.id}`, base).toString(),
      lastModified: product.updatedAt,
    })),
  ];
}
