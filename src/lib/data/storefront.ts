import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { adminDb } from "@/lib/firebase/admin";
import type { Product, PublicSettings } from "@/lib/domain/types";
import { CATALOG_TAG, SETTINGS_TAG } from "./cache-tags";
import { productFromDoc, publicSettingsFromData } from "./converters";

/**
 * Public, cached reads for the storefront. Cached results are shared by all
 * visitors and expire as soon as the owner changes a product or a setting.
 * Prices shown here are for display; orders always re-read the live price.
 */

export async function getActiveProducts(): Promise<Product[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const snap = await adminDb().collection("products").where("status", "==", "ACTIVE").get();
  return snap.docs
    .map(productFromDoc)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
}

export async function getActiveProduct(id: string): Promise<Product | null> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  if (!/^[a-z0-9-]{1,100}$/.test(id)) return null;
  const doc = await adminDb().collection("products").doc(id).get();
  if (!doc.exists) return null;
  const product = productFromDoc(doc);
  return product.status === "ACTIVE" ? product : null;
}

export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const doc = await adminDb().collection("settings").doc("public").get();
  return publicSettingsFromData(doc.data());
}
