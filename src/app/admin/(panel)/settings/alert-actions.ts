"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/session";
import { adminDb } from "@/lib/firebase/admin";
import { removeDevice, saveDevice, sendToDevice, type Outcome } from "@/lib/push/devices";
import type { DeviceAlert } from "@/lib/push/send";
import { subscriptionSchema } from "@/lib/push/subscription";

export interface AlertResult {
  /** Whether this device now gets alerts. */
  on: boolean;
  ok: boolean;
  message: string;
}

const TEST_ALERT: DeviceAlert = {
  title: "Order alerts are on",
  body: "New orders will appear here like this.",
  path: "/admin/orders",
  tag: "test",
};

const RESULT: Record<Outcome, AlertResult> = {
  sent: { on: true, ok: true, message: "Test alert sent. It should appear in a few seconds." },
  failed: { on: true, ok: false, message: "The test alert could not be sent. Wait a minute and try again." },
  gone: { on: false, ok: false, message: "Alerts had stopped on this device. Turn them on again." },
};

const deviceIdSchema = z.string().regex(/^[0-9a-f]{64}$/);

export async function turnOnAlerts(input: unknown): Promise<AlertResult> {
  const admin = await requireAdmin();
  const subscription = subscriptionSchema.safeParse(input);
  if (!subscription.success) {
    return { on: false, ok: false, message: "Alerts do not work in this browser. Open the dashboard in Chrome instead." };
  }
  const id = await saveDevice(adminDb(), admin.uid, subscription.data);
  const outcome = await sendToDevice(adminDb(), admin.uid, id, TEST_ALERT);
  refresh();
  return RESULT[outcome];
}

export async function sendTestAlert(id: string): Promise<AlertResult> {
  const admin = await requireAdmin();
  const device = deviceIdSchema.safeParse(id);
  if (!device.success) return RESULT.gone;
  const outcome = await sendToDevice(adminDb(), admin.uid, device.data, TEST_ALERT);
  if (outcome === "gone") refresh();
  return RESULT[outcome];
}

export async function turnOffAlerts(id: string): Promise<void> {
  const admin = await requireAdmin();
  const device = deviceIdSchema.safeParse(id);
  if (!device.success) return;
  await removeDevice(adminDb(), admin.uid, device.data);
  refresh();
}
