import "server-only";
import { Timestamp, type DocumentSnapshot, type Firestore } from "firebase-admin/firestore";
import { deviceId } from "./device-id";
import { pushKeys, type PushKeys } from "./keys";
import { sendAlert, type DeviceAlert, type SendAlert } from "./send";
import type { Subscription } from "./subscription";

/** The phones and computers that have order alerts turned on. Callers check the admin session first. */

const COLLECTION = "alertDevices";

export async function saveDevice(db: Firestore, adminUid: string, subscription: Subscription): Promise<string> {
  const id = await deviceId(subscription.endpoint);
  await db.collection(COLLECTION).doc(id).set({ ...subscription, adminUid, savedAt: Timestamp.now() });
  return id;
}

export async function removeDevice(db: Firestore, adminUid: string, id: string): Promise<void> {
  const device = await findDevice(db, adminUid, id);
  await device?.ref.delete();
}

export async function listDeviceIds(db: Firestore, adminUid: string): Promise<string[]> {
  const devices = await db.collection(COLLECTION).where("adminUid", "==", adminUid).get();
  return devices.docs.map((device) => device.id);
}

/** Sends to one of the admin's own devices. */
export async function sendToDevice(
  db: Firestore,
  adminUid: string,
  id: string,
  alert: DeviceAlert,
  send: SendAlert = sendAlert,
): Promise<Outcome> {
  const device = await findDevice(db, adminUid, id);
  return device ? deliver(await pushKeys(db), device, alert, send) : "gone";
}

/** Sends to every device whose owner still has access to the dashboard. */
export async function sendToEveryone(
  db: Firestore,
  alert: DeviceAlert,
  send: SendAlert = sendAlert,
): Promise<{ sent: number; failed: number }> {
  const [devices, admins] = await Promise.all([db.collection(COLLECTION).get(), db.collection("admins").get()]);
  if (devices.empty) return { sent: 0, failed: 0 };

  const allowed = new Set(admins.docs.map((admin) => admin.id));
  const keys = await pushKeys(db);
  const outcomes = await Promise.all(
    devices.docs.map(async (device): Promise<Outcome> => {
      if (allowed.has(device.get("adminUid"))) return deliver(keys, device, alert, send);
      await device.ref.delete();
      return "gone";
    }),
  );
  return {
    sent: outcomes.filter((outcome) => outcome === "sent").length,
    failed: outcomes.filter((outcome) => outcome === "failed").length,
  };
}

/** "gone" means the device no longer has alerts on, so it has been forgotten. */
export type Outcome = "sent" | "failed" | "gone";

async function deliver(keys: PushKeys, device: DocumentSnapshot, alert: DeviceAlert, send: SendAlert): Promise<Outcome> {
  try {
    await send(keys, { endpoint: device.get("endpoint"), keys: device.get("keys") }, alert);
    return "sent";
  } catch (error) {
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await device.ref.delete();
      return "gone";
    }
    console.error("An order alert could not be sent:", status ?? (error instanceof Error ? error.message : "unknown error"));
    return "failed";
  }
}

async function findDevice(db: Firestore, adminUid: string, id: string): Promise<DocumentSnapshot | null> {
  const device = await db.collection(COLLECTION).doc(id).get();
  return device.exists && device.get("adminUid") === adminUid ? device : null;
}
