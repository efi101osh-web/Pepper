import type { OrderStatus, PaymentStatus, SalesBucket } from "./types";

function assertWholeNaira(value: number, label: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${label} must be a whole, non-negative naira amount`);
  }
}

export function lineTotal(unitPrice: number, quantity: number): number {
  assertWholeNaira(unitPrice, "Unit price");
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new RangeError("Quantity must be a whole number of at least 1");
  }
  const total = unitPrice * quantity;
  assertWholeNaira(total, "Line total");
  return total;
}

export function orderSubtotal(lines: ReadonlyArray<{ lineTotal: number }>): number {
  return lines.reduce((sum, line) => sum + line.lineTotal, 0);
}

export function totalDue(subtotal: number, deliveryFee: number | null): number {
  return subtotal + (deliveryFee ?? 0);
}

/**
 * Paid sales are only orders the owner has marked paid and not cancelled.
 * Unpaid values are tracked separately and are never reported as revenue.
 */
export function salesBucketFor(status: OrderStatus, paymentStatus: PaymentStatus): SalesBucket {
  if (status === "CANCELLED") return "NONE";
  return paymentStatus === "PAID" ? "PAID" : "PENDING";
}
