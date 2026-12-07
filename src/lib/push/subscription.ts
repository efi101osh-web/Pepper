import { z } from "zod";

/** The companies that deliver browser notifications. Alerts are never sent anywhere else. */
const PUSH_SERVICES = ["googleapis.com", "google.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];

function isPushAddress(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    url.protocol === "https:" &&
    url.port === "" &&
    url.username === "" &&
    url.password === "" &&
    PUSH_SERVICES.some((service) => url.hostname.endsWith(`.${service}`))
  );
}

/** What a browser hands over when someone turns on alerts: where to send them and how to encrypt them. */
export const subscriptionSchema = z.object({
  endpoint: z.string().max(2000).refine(isPushAddress),
  keys: z.object({
    p256dh: z.string().regex(/^[\w-]{87}=?$/),
    auth: z.string().regex(/^[\w-]{22}(==)?$/),
  }),
});

export type Subscription = z.output<typeof subscriptionSchema>;
