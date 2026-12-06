import { z } from "zod";
import { normalizePhone } from "@/lib/domain/phone";
import { PAYMENT_METHOD } from "@/lib/domain/types";

/** Technical guard against absurd input, not a business limit. */
export const MAX_QUANTITY = 100_000;
export const MAX_ORDER_LINES = 20;

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => normalizePhone(value) !== null, {
    message: "Enter a valid phone number, for example 0803 123 4567.",
  })
  .transform((value) => normalizePhone(value) as string);

export const orderItemSchema = z.object({
  productId: z.string().trim().min(1).max(100),
  quantity: z
    .number({ message: "Enter a quantity in whole kilograms." })
    .int({ message: "Enter a quantity in whole kilograms." })
    .min(1, { message: "The minimum order is 1 kg." })
    .max(MAX_QUANTITY, { message: "That quantity is too large to order online. Contact us directly." }),
  /** Price the customer saw. If it no longer matches, the order is not placed. */
  expectedUnitPrice: z.number().int().min(0),
});

export const orderInputSchema = z.object({
  idempotencyKey: z.uuid({ message: "This order form has expired. Refresh the page and try again." }),
  customer: z.object({
    name: z
      .string()
      .trim()
      .min(2, { message: "Enter your full name." })
      .max(80, { message: "Name must be 80 characters or fewer." }),
    phone: phoneSchema,
    location: z
      .string()
      .trim()
      .min(3, { message: "Enter your location or delivery address." })
      .max(300, { message: "Location must be 300 characters or fewer." }),
  }),
  instructions: z
    .string()
    .trim()
    .max(1000, { message: "Instructions must be 1,000 characters or fewer." })
    .default(""),
  paymentMethod: z.enum(PAYMENT_METHOD, { message: "Choose bank transfer or cash." }),
  items: z
    .array(orderItemSchema)
    .min(1, { message: "Your cart is empty." })
    .max(MAX_ORDER_LINES, { message: "Too many items in one order." }),
});

export type OrderInput = z.output<typeof orderInputSchema>;

/** Field path ("customer.phone") to the first message for that field. */
export type FieldErrors = Record<string, string>;

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!(key in errors)) errors[key] = issue.message;
  }
  return errors;
}

/** Combine repeated lines for the same product into one. */
export function mergeItems(items: OrderInput["items"]): OrderInput["items"] {
  const merged = new Map<string, OrderInput["items"][number]>();
  for (const item of items) {
    const existing = merged.get(item.productId);
    if (existing) existing.quantity += item.quantity;
    else merged.set(item.productId, { ...item });
  }
  return [...merged.values()];
}
