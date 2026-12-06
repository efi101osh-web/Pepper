import "server-only";
import { Timestamp, type Firestore } from "firebase-admin/firestore";
import type { StoredImage } from "@/lib/domain/types";
import type { BusinessSettingsInput, NotificationSettingsInput } from "@/lib/validation/settings-input";

/** Settings changes. Callers check the admin session and expire the storefront cache. */

export async function saveBusinessSettings(
  db: Firestore,
  input: BusinessSettingsInput,
  images: { logo: StoredImage | null; heroImage: StoredImage | null },
): Promise<void> {
  await db
    .collection("settings")
    .doc("public")
    .set({ ...input, logo: images.logo, heroImage: images.heroImage, updatedAt: Timestamp.now() }, { merge: true });
}

export async function saveNotificationSettings(db: Firestore, input: NotificationSettingsInput): Promise<void> {
  await db
    .collection("settings")
    .doc("private")
    .set({ ...input, updatedAt: Timestamp.now() }, { merge: true });
}
