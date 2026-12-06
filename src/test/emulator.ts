import { Timestamp, type Firestore } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase/admin";
import type { Availability, ProductStatus } from "@/lib/domain/types";

/** Helpers for tests that run against the Firestore emulator. */

export function testDb(): Firestore {
  const projectId = process.env.FIREBASE_PROJECT_ID;
  if (!projectId?.startsWith("demo-") || !process.env.FIRESTORE_EMULATOR_HOST) {
    throw new Error("Emulator tests must run against a demo-* project on the emulator.");
  }
  return adminDb();
}

export async function clearFirestore(): Promise<void> {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const response = await fetch(
    `http://${host}/emulator/v1/projects/${projectId}/databases/(default)/documents`,
    { method: "DELETE" },
  );
  if (!response.ok) throw new Error(`Could not clear the emulator: ${response.status}`);
}

export async function putProduct(
  db: Firestore,
  id: string,
  fields: Partial<{
    name: string;
    unitPrice: number;
    availability: Availability;
    status: ProductStatus;
    minQuantity: number;
  }> = {},
): Promise<void> {
  const now = Timestamp.now();
  await db.collection("products").doc(id).set({
    name: id,
    description: `${id} description`,
    unitPrice: 4000,
    unit: "kg",
    minQuantity: 1,
    availability: "AVAILABLE",
    status: "ACTIVE",
    image: null,
    sortOrder: 1,
    createdAt: now,
    updatedAt: now,
    ...fields,
  });
}
