"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { changeOrderStatus, changePaymentStatus, updateDelivery, type MutationResult } from "@/lib/admin/order-mutations";
import { requireAdmin } from "@/lib/auth/session";
import { ORDER_STATUS, PAYMENT_STATUS } from "@/lib/domain/types";
import { adminDb } from "@/lib/firebase/admin";

/** Server actions for the order screen. Each one checks the admin session itself. */

export type ActionState = MutationResult | null;

const orderId = z.uuid();
const MAX_FEE = 10_000_000;

const statusInput = z.object({
  orderId,
  to: z.enum(ORDER_STATUS),
  note: z.string().trim().max(500).optional().transform((v) => v || null),
});

const paymentInput = z.object({ orderId, status: z.enum(PAYMENT_STATUS) });

const deliveryInput = z.object({
  orderId,
  arrangement: z.string().trim().max(1000, { message: "Keep the delivery notes under 1,000 characters." }),
  fee: z
    .string()
    .trim()
    .transform((v) => v.replace(/[₦,\s]/g, ""))
    .refine((v) => v === "" || /^\d+$/.test(v), { message: "Enter the delivery fee in whole naira, or leave it empty." })
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || v <= MAX_FEE, { message: "That delivery fee looks too large." }),
});

function invalid(error: z.ZodError): MutationResult {
  return { ok: false, message: error.issues[0]?.message ?? "Check the details and try again." };
}

export async function setOrderStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = statusInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const result = await changeOrderStatus(adminDb(), admin.email, parsed.data.orderId, parsed.data.to, parsed.data.note);
  refresh();
  return result;
}

export async function setPaymentStatus(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = paymentInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const result = await changePaymentStatus(adminDb(), admin.email, parsed.data.orderId, parsed.data.status);
  refresh();
  return result;
}

export async function saveDelivery(_previous: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = deliveryInput.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const result = await updateDelivery(adminDb(), admin.email, parsed.data.orderId, parsed.data.arrangement, parsed.data.fee);
  refresh();
  return result;
}
