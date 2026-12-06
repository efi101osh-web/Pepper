import type { Availability, OrderStatus, PaymentMethod, PaymentStatus } from "./types";

/**
 * NEW                   submitted by the customer, not yet handled
 * AWAITING_CONFIRMATION the owner has been in touch and is waiting on the customer
 * CONFIRMED             total and delivery agreed
 * PROCESSING            being prepared or out for delivery
 * COMPLETED             delivered or collected
 * CANCELLED             declined or called off
 *
 * Completed and cancelled orders can be reopened so a mis-tap can be undone.
 */
export const ALLOWED_TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  NEW: ["CONFIRMED", "AWAITING_CONFIRMATION", "CANCELLED"],
  AWAITING_CONFIRMATION: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "COMPLETED", "CANCELLED"],
  PROCESSING: ["COMPLETED", "CANCELLED"],
  COMPLETED: ["PROCESSING"],
  CANCELLED: ["AWAITING_CONFIRMATION"],
};

export function nextStatuses(from: OrderStatus): readonly OrderStatus[] {
  return ALLOWED_TRANSITIONS[from];
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export const ORDER_STATUS_LABEL: Readonly<Record<OrderStatus, string>> = {
  NEW: "New",
  AWAITING_CONFIRMATION: "Awaiting confirmation",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

/** Verb used on the button that moves an order into each status. */
export const ORDER_STATUS_ACTION: Readonly<Record<OrderStatus, string>> = {
  NEW: "Mark as new",
  AWAITING_CONFIRMATION: "Mark awaiting confirmation",
  CONFIRMED: "Confirm order",
  PROCESSING: "Mark processing",
  COMPLETED: "Mark completed",
  CANCELLED: "Cancel order",
};

export const PAYMENT_STATUS_LABEL: Readonly<Record<PaymentStatus, string>> = {
  UNPAID: "Unpaid",
  PAYMENT_PENDING: "Payment pending",
  PAID: "Paid",
};

export const PAYMENT_METHOD_LABEL: Readonly<Record<PaymentMethod, string>> = {
  BANK_TRANSFER: "Bank transfer",
  CASH: "Cash",
};

export const AVAILABILITY_LABEL: Readonly<Record<Availability, string>> = {
  AVAILABLE: "Available",
  LOW_STOCK: "Low stock",
  UNAVAILABLE: "Unavailable",
};

export function isOrderable(availability: Availability): boolean {
  return availability !== "UNAVAILABLE";
}
