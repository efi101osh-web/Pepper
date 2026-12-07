import "server-only";
import { Timestamp, type Firestore } from "firebase-admin/firestore";
import { orderFromDoc, privateSettingsFromData } from "@/lib/data/converters";
import { adminDb } from "@/lib/firebase/admin";
import { newOrderAlert } from "./message";
import { PROVIDERS, type NotificationProvider } from "./providers";

/**
 * Sends the new-order alert on every channel that is set up. The in-dashboard
 * alert is written together with the order itself, so it never depends on this
 * running.
 *
 * Each channel gets one record, `notifications/{orderId}_{CHANNEL}`, created
 * before sending; if the record already exists the channel is skipped, which
 * prevents duplicate alerts for the same order.
 */
export async function dispatchOrderNotifications(
  orderId: string,
  db: Firestore = adminDb(),
  providers: readonly NotificationProvider[] = PROVIDERS,
): Promise<void> {
  const active = providers.filter((provider) => provider.isConfigured());
  if (active.length === 0) return;

  const [orderSnap, settingsSnap] = await Promise.all([
    db.collection("orders").doc(orderId).get(),
    db.collection("settings").doc("private").get(),
  ]);
  if (!orderSnap.exists) return;
  const order = orderFromDoc(orderSnap);
  const settings = privateSettingsFromData(settingsSnap.data());
  const alert = newOrderAlert(order);

  await Promise.all(
    active.map(async (provider) => {
      const ref = db.collection("notifications").doc(`${orderId}_${provider.channel}`);
      const now = Timestamp.now();
      try {
        await ref.create({
          orderId,
          reference: order.reference,
          type: "NEW_ORDER",
          channel: provider.channel,
          status: "PENDING",
          read: false,
          error: null,
          createdAt: now,
          updatedAt: now,
        });
      } catch {
        return; // Already sent or in progress for this order and channel.
      }
      try {
        const outcome = await provider.send(alert, { db, settings });
        await ref.update({
          status: outcome === "skipped" ? "SKIPPED" : "SENT",
          error: outcome === "skipped" ? "No recipient set for this channel." : null,
          updatedAt: Timestamp.now(),
        });
      } catch (error) {
        await ref.update({
          status: "FAILED",
          error: error instanceof Error ? error.message.slice(0, 300) : "Unknown error",
          updatedAt: Timestamp.now(),
        });
      }
    }),
  );
}
