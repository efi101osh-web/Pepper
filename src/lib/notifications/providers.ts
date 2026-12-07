import "server-only";
import type { Firestore } from "firebase-admin/firestore";
import type { PrivateSettings } from "@/lib/domain/types";
import type { OrderAlert } from "./message";
import { phoneAlerts } from "./phone-alerts";

export type NotificationChannel = "PHONE" | "WHATSAPP" | "SMS" | "EMAIL";

/**
 * One way of delivering the new-order alert. A provider is only used when
 * `isConfigured()` is true. One that needs an account with an outside service
 * should check there that its keys are present in the environment.
 *
 * `send` returns "sent" once the alert is handed over for delivery, "skipped"
 * when there is no one to send it to, and throws on failure.
 */
export interface NotificationProvider {
  channel: NotificationChannel;
  isConfigured(): boolean;
  send(alert: OrderAlert, context: { db: Firestore; settings: PrivateSettings }): Promise<"sent" | "skipped">;
}

/**
 * WhatsApp, SMS and email each need an account with a provider, and most charge
 * per message, so the owner chooses before any is added. See
 * docs/notifications.md for the options.
 */
export const PROVIDERS: readonly NotificationProvider[] = [phoneAlerts()];

export const CHANNEL_LABEL: Readonly<Record<NotificationChannel, string>> = {
  PHONE: "Phone alerts",
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  EMAIL: "Email",
};
