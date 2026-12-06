import "server-only";
import { Timestamp, type Firestore } from "firebase-admin/firestore";
import type { Availability, StoredImage } from "@/lib/domain/types";
import { slugify, type ProductInput } from "@/lib/validation/product-input";

/**
 * Product changes. Callers check the admin session and expire the storefront
 * cache afterwards. Orders are unaffected: they keep their own snapshots.
 */

export async function createProduct(db: Firestore, input: ProductInput, image: StoredImage | null): Promise<string> {
  const products = db.collection("products");
  const all = await products.select("sortOrder").get();
  const sortOrder = all.docs.reduce((max, doc) => Math.max(max, Number(doc.get("sortOrder")) || 0), 0) + 1;
  const base = slugify(input.name);
  const now = Timestamp.now();

  for (let n = 1; n <= 50; n++) {
    const id = n === 1 ? base : `${base}-${n}`;
    try {
      await products.doc(id).create({
        name: input.name,
        description: input.description,
        unitPrice: input.unitPrice,
        unit: input.unit,
        minQuantity: input.minQuantity,
        availability: input.availability,
        status: input.onSale ? "ACTIVE" : "INACTIVE",
        image,
        sortOrder,
        createdAt: now,
        updatedAt: now,
      });
      return id;
    } catch (error) {
      if ((error as { code?: number }).code !== 6) throw error; // 6 = already exists: try the next id
    }
  }
  throw new Error("Could not find a free product id.");
}

export async function updateProduct(
  db: Firestore,
  id: string,
  input: ProductInput,
  image: StoredImage | null,
): Promise<boolean> {
  const ref = db.collection("products").doc(id);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return false;
    const wasArchived = snap.get("status") === "ARCHIVED";
    tx.update(ref, {
      name: input.name,
      description: input.description,
      unitPrice: input.unitPrice,
      unit: input.unit,
      minQuantity: input.minQuantity,
      availability: input.availability,
      // Saving an archived product keeps it archived; restoring is a separate step.
      status: wasArchived ? "ARCHIVED" : input.onSale ? "ACTIVE" : "INACTIVE",
      image,
      updatedAt: Timestamp.now(),
    });
    return true;
  });
}

export async function setAvailability(db: Firestore, id: string, availability: Availability): Promise<boolean> {
  const ref = db.collection("products").doc(id);
  try {
    await ref.update({ availability, updatedAt: Timestamp.now() });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 5) return false; // not found
    throw error;
  }
}

export async function setArchived(db: Firestore, id: string, archived: boolean): Promise<boolean> {
  const ref = db.collection("products").doc(id);
  try {
    await ref.update({ status: archived ? "ARCHIVED" : "INACTIVE", updatedAt: Timestamp.now() });
    return true;
  } catch (error) {
    if ((error as { code?: number }).code === 5) return false;
    throw error;
  }
}
