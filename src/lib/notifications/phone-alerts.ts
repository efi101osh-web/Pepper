import "server-only";
import { sendToEveryone } from "@/lib/push/devices";
import { sendAlert, type SendAlert } from "@/lib/push/send";
import type { NotificationProvider } from "./providers";

/** A notification on each device where someone has turned on alerts in the dashboard. */
export function phoneAlerts(send: SendAlert = sendAlert): NotificationProvider {
  return {
    channel: "PHONE",
    isConfigured: () => true,
    async send({ device }, { db }) {
      const { sent, failed } = await sendToEveryone(db, device, send);
      if (sent > 0) return "sent";
      if (failed > 0) throw new Error("No device could be reached.");
      return "skipped";
    },
  };
}
