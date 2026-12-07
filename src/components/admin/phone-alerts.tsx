"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { BellOff, BellRing } from "lucide-react";
import { sendTestAlert, turnOffAlerts, turnOnAlerts, type AlertResult } from "@/app/admin/(panel)/settings/alert-actions";
import { alertStatus, currentDeviceId, subscribe, unsubscribe, type AlertSetup, type AlertStatus } from "@/lib/push/browser";
import { FormMessage, buttonClass } from "./ui";

const NOT_REACHED = "That did not work. Check your internet connection and try again. If it keeps happening, use Chrome.";
const STOPPED: AlertResult = { on: false, ok: false, message: "Alerts had stopped on this device. Turn them on again." };

/** The switch for order alerts on the phone or computer it is shown on. */
function usePhoneAlerts({ publicKey, deviceIds }: AlertSetup) {
  const [status, setStatus] = useState<AlertStatus | null>(null);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [working, startWorking] = useTransition();
  const knownDevices = deviceIds.join();

  useEffect(() => {
    let current = true;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      alertStatus({ publicKey, deviceIds: knownDevices.split(",") }).then(
        (found) => current && setStatus(found),
        () => current && setStatus("unsupported"),
      );
    };
    check();
    // The owner may have just allowed notifications in the phone's own settings.
    document.addEventListener("visibilitychange", check);
    return () => {
      current = false;
      document.removeEventListener("visibilitychange", check);
    };
  }, [publicKey, knownDevices]);

  function run(task: () => Promise<{ status: AlertStatus; result: { ok: boolean; message: string } | null }>) {
    setResult(null);
    startWorking(async () => {
      try {
        const outcome = await task();
        setStatus(outcome.status);
        setResult(outcome.result);
      } catch (error) {
        unstable_rethrow(error); // Signed out: lets Next show the sign-in page.
        setResult({ ok: false, message: NOT_REACHED });
      }
    });
  }

  /** Forgets an alert address that no longer works, so turning alerts on asks for a new one. */
  async function settle(result: AlertResult) {
    if (!result.on) await unsubscribe();
    return { status: result.on ? ("on" as const) : ("off" as const), result };
  }

  return {
    status,
    result,
    working,
    turnOn: () =>
      run(async () => {
        const permission = await Notification.requestPermission();
        if (permission === "denied") return { status: "blocked", result: null };
        if (permission !== "granted") {
          return { status: "off", result: { ok: false, message: "Alerts are still off. They need your permission to appear." } };
        }
        return settle(await turnOnAlerts(await subscribe(publicKey)));
      }),
    sendTest: () =>
      run(async () => {
        const id = await currentDeviceId();
        return settle(id ? await sendTestAlert(id) : STOPPED);
      }),
    turnOff: () =>
      run(async () => {
        const id = await unsubscribe();
        // Off from here on, whatever happens next: the old address no longer works.
        setStatus("off");
        if (id) await turnOffAlerts(id);
        return { status: "off", result: null };
      }),
  };
}

type PhoneAlertControls = ReturnType<typeof usePhoneAlerts>;

/** Order alerts on the Settings page. */
export function PhoneAlerts(setup: AlertSetup) {
  const alerts = usePhoneAlerts(setup);
  return (
    <div className="flex min-h-40 flex-col gap-4 rounded-md bg-cream p-4">
      <Explanation status={alerts.status} />
      <Buttons alerts={alerts} />
      <FormMessage state={alerts.result} pending={false} />
    </div>
  );
}

const DISMISSED_KEY = "order-alerts-reminder";

/** Shown on the Overview page until alerts are on, or the owner says not now. */
export function PhoneAlertsReminder(setup: AlertSetup) {
  const alerts = usePhoneAlerts(setup);
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || alerts.status === null || alerts.status === "unsupported") return null;
  // Once on, stay only to say so, or to explain a test that did not arrive.
  if (alerts.status === "on" ? !alerts.result && !alerts.working : wasDismissed()) return null;

  function dismiss() {
    try {
      localStorage.setItem(DISMISSED_KEY, "yes");
    } catch {
      // The browser keeps nothing between visits, so the reminder comes back next time.
    }
    setDismissed(true);
  }

  return (
    <section aria-label="Order alerts" className="flex flex-col gap-4 rounded-lg border-2 border-forest bg-white p-4 sm:p-5">
      <Explanation status={alerts.status} />
      <Buttons alerts={alerts}>
        {alerts.status !== "on" && (
          <button type="button" onClick={dismiss} disabled={alerts.working} className={buttonClass("quiet", "flex-auto sm:flex-none")}>
            Not now
          </button>
        )}
      </Buttons>
      <FormMessage state={alerts.result} pending={false} />
    </section>
  );
}

function wasDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED_KEY) !== null;
  } catch {
    return false;
  }
}

/** Signing out stops this device's alerts, since they show customers' names. */
export async function stopAlertsBeforeSignOut(): Promise<void> {
  try {
    localStorage.removeItem(DISMISSED_KEY);
    const id = await Promise.race([unsubscribe(), new Promise<null>((resolve) => setTimeout(resolve, 3000, null))]);
    if (id) await turnOffAlerts(id);
  } catch {
    // Never stand in the way of signing out.
  }
}

function Explanation({ status }: { status: AlertStatus | null }) {
  const Icon = status === "on" ? BellRing : BellOff;
  return (
    <div className="flex items-start gap-3">
      <Icon aria-hidden className={`mt-0.5 size-6 shrink-0 ${status === "on" ? "text-ok" : "text-stone"}`} />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-semibold">{TITLE[status ?? "checking"]}</p>
        <div className="text-[0.95rem] text-stone">{status && DETAIL[status]}</div>
      </div>
    </div>
  );
}

const TITLE: Record<AlertStatus | "checking", string> = {
  checking: "Checking this device…",
  on: "Alerts are on for this device",
  off: "Alerts are off on this device",
  blocked: "Notifications are blocked on this device",
  "install-first": "Add the dashboard to your home screen first",
  unsupported: "This browser cannot show alerts",
};

const DETAIL: Record<AlertStatus, ReactNode> = {
  on: "Every new order appears here, even when the dashboard is closed.",
  off: "Turn them on to hear about every new order, even when the dashboard is closed. They are free.",
  blocked: (
    <>
      In Chrome, tap the icon beside the web address, then Permissions, and allow Notifications. If you opened the
      dashboard from your home screen, allow them in your phone&rsquo;s Settings instead.
    </>
  ),
  "install-first": (
    <>
      <p>iPhones and iPads only show alerts from sites on the home screen.</p>
      <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5">
        <li>Open this page in Safari and tap the Share button.</li>
        <li>Choose Add to Home Screen, then Add.</li>
        <li>Open the dashboard from your home screen, sign in and turn on alerts.</li>
      </ol>
    </>
  ),
  unsupported: "Open the dashboard in Chrome on your phone. On an iPhone, update iOS first.",
};

function Buttons({ alerts, children }: { alerts: PhoneAlertControls; children?: ReactNode }) {
  const { status, working } = alerts;
  return (
    <div className="flex flex-wrap gap-3 empty:hidden">
      {status === "off" && (
        <button type="button" onClick={alerts.turnOn} disabled={working} className={buttonClass("primary", "flex-auto sm:flex-none")}>
          {working ? "Turning on…" : "Turn on alerts"}
        </button>
      )}
      {status === "on" && (
        <>
          <button type="button" onClick={alerts.sendTest} disabled={working} className={buttonClass("primary", "flex-auto sm:flex-none")}>
            {working ? "Please wait…" : "Send a test alert"}
          </button>
          <button type="button" onClick={alerts.turnOff} disabled={working} className={buttonClass("quiet", "flex-auto sm:flex-none")}>
            Turn off
          </button>
        </>
      )}
      {children}
    </div>
  );
}
