import { deviceId } from "./device-id";
import { alertSupport } from "./support";

/** Turning order alerts on and off in the browser this code is running in. */

export type AlertStatus = "unsupported" | "install-first" | "blocked" | "off" | "on";

export interface AlertSetup {
  publicKey: string;
  /** The signed-in admin's devices that have alerts on. */
  deviceIds: string[];
}

const WORKER = "/admin-sw.js";
const SCOPE = "/admin";
const WORKER_LIMIT_MS = 15_000;

export async function alertStatus({ publicKey, deviceIds }: AlertSetup): Promise<AlertStatus> {
  const support = alertSupport({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    canReceiveAlerts: canReceiveAlerts(),
    openedFromHomeScreen: window.matchMedia("(display-mode: standalone)").matches,
  });
  if (support !== "ready") return support;
  if (Notification.permission === "denied") return "blocked";
  if (Notification.permission !== "granted") return "off";

  const subscription = await currentSubscription();
  if (!subscription || !usesKey(subscription, publicKey)) return "off";
  return deviceIds.includes(await deviceId(subscription.endpoint)) ? "on" : "off";
}

/** Call after the owner has allowed notifications. */
export async function subscribe(publicKey: string): Promise<PushSubscriptionJSON> {
  const registration = await navigator.serviceWorker.register(WORKER, { scope: SCOPE, updateViaCache: "none" });
  await started(registration);
  const existing = await registration.pushManager.getSubscription();
  if (existing && usesKey(existing, publicKey)) return existing.toJSON();
  await existing?.unsubscribe();
  const created = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
  return created.toJSON();
}

/** Stops alerts on this device. Returns its id, or null if alerts were not on. */
export async function unsubscribe(): Promise<string | null> {
  if (!canReceiveAlerts()) return null;
  const subscription = await currentSubscription();
  if (!subscription) return null;
  await subscription.unsubscribe();
  return deviceId(subscription.endpoint);
}

export async function currentDeviceId(): Promise<string | null> {
  const subscription = await currentSubscription();
  return subscription && deviceId(subscription.endpoint);
}

function canReceiveAlerts(): boolean {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const registration = await navigator.serviceWorker.getRegistration(SCOPE);
  return (await registration?.pushManager.getSubscription()) ?? null;
}

/** Browsers refuse to turn on alerts until the background script has started. */
async function started(registration: ServiceWorkerRegistration): Promise<void> {
  const worker = registration.active ?? registration.waiting ?? registration.installing;
  if (!worker || worker.state === "activated") return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("The alert script did not start.")), WORKER_LIMIT_MS);
    worker.addEventListener("statechange", () => {
      if (worker.state !== "activated" && worker.state !== "redundant") return;
      clearTimeout(timer);
      if (worker.state === "activated") resolve();
      else reject(new Error("The alert script could not be installed."));
    });
  });
}

function usesKey(subscription: PushSubscription, publicKey: string): boolean {
  const key = subscription.options.applicationServerKey;
  if (!key) return false;
  const base64 = btoa(String.fromCharCode(...new Uint8Array(key)));
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") === publicKey;
}
