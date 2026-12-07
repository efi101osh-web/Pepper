import "server-only";
import { Timestamp, type Firestore } from "firebase-admin/firestore";
import webPush from "web-push";

export interface PushKeys {
  publicKey: string;
  privateKey: string;
}

/**
 * The keys that prove an alert came from this website. Made the first time they
 * are needed and kept in the database, which only the server can read, so there
 * is nothing to set up. Deleting them turns alerts off on every device.
 */
export async function pushKeys(db: Firestore): Promise<PushKeys> {
  const ref = db.collection("secrets").doc("webPush");
  return db.runTransaction(async (tx) => {
    const saved = await tx.get(ref);
    if (saved.exists) return { publicKey: saved.get("publicKey"), privateKey: saved.get("privateKey") };
    const keys = webPush.generateVAPIDKeys();
    tx.create(ref, { ...keys, createdAt: Timestamp.now() });
    return keys;
  });
}
