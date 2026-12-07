import "server-only";
import webPush from "web-push";
import { siteUrl } from "@/lib/config/site-url";
import type { PushKeys } from "./keys";
import type { Subscription } from "./subscription";

/** What public/admin-sw.js shows on the owner's device. */
export interface DeviceAlert {
  title: string;
  body: string;
  /** Dashboard page that opens when the alert is tapped. */
  path: string;
  /** A second alert with the same tag replaces the first. */
  tag: string;
}

export type SendAlert = (keys: PushKeys, device: Subscription, alert: DeviceAlert) => Promise<void>;

/** Keep trying for a day, for a phone that is off or out of data. */
const KEEP_FOR_SECONDS = 24 * 60 * 60;
const TIMEOUT_MS = 8000;

/** Sends one alert. It is encrypted so that only the device it is for can read it. */
export const sendAlert: SendAlert = async (keys, device, alert) => {
  const site = siteUrl();
  await webPush.sendNotification(device, JSON.stringify(alert), {
    vapidDetails: {
      // Who to contact about these alerts; the delivery services require one.
      subject: site.protocol === "https:" ? site.origin : "mailto:local@example.com",
      ...keys,
    },
    TTL: KEEP_FOR_SECONDS,
    urgency: "high",
    timeout: TIMEOUT_MS,
  });
};
