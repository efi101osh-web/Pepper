import "server-only";
import type { PrivateSettings } from "@/lib/domain/types";
import type { OrderAlert } from "./message";

export type NotificationChannel = "WHATSAPP" | "SMS" | "EMAIL";

/**
 * An outside service that delivers the new-order alert. A provider is only
 * used when `isConfigured()` is true, which should check that its account
 * keys are present in the environment.
 *
 * `send` returns "sent" on confirmed delivery to the provider, "skipped" when
 * there is no recipient for this channel in the owner's settings, and throws
 * on failure.
 */
export interface NotificationProvider {
  channel: NotificationChannel;
  /** Name shown in the dashboard, e.g. "SMS". */
  label: string;
  isConfigured(): boolean;
  send(alert: OrderAlert, settings: PrivateSettings): Promise<"sent" | "skipped">;
}

/**
 * No outside channel is connected yet. Each needs an account with a provider,
 * and most charge per message, so the owner chooses before any is added.
 * See docs/notifications.md for the options.
 */
export const PROVIDERS: readonly NotificationProvider[] = [];

export const CHANNEL_LABEL: Readonly<Record<NotificationChannel, string>> = {
  WHATSAPP: "WhatsApp",
  SMS: "SMS",
  EMAIL: "Email",
};
