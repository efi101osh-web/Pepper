import "server-only";
import { randomInt } from "node:crypto";
import { Timestamp, type Firestore } from "firebase-admin/firestore";
import { orderFromDoc, productFromDoc } from "@/lib/data/converters";
import { isOrderable } from "@/lib/domain/order-status";
import { lineTotal, orderSubtotal } from "@/lib/domain/pricing";
import { generateOrderReference } from "@/lib/domain/reference";
import type { Availability, OrderLine, PaymentMethod } from "@/lib/domain/types";
import { mergeItems, type OrderInput } from "@/lib/validation/order-input";

/** What the customer gets back: enough for the confirmation screen, nothing private. */
export interface OrderReceipt {
  reference: string;
  lines: OrderLine[];
  subtotal: number;
  paymentMethod: PaymentMethod;
  createdAt: string;
}

export type ItemProblem =
  | { productId: string; kind: "missing" }
  | { productId: string; kind: "unavailable"; name: string; availability: Availability }
  | { productId: string; kind: "price-changed"; name: string; unit: string; previousUnitPrice: number; currentUnitPrice: number }
  | { productId: string; kind: "below-minimum"; name: string; unit: string; minQuantity: number };

export type CreateOrderResult =
  | { ok: true; orderId: string; duplicate: boolean; receipt: OrderReceipt }
  | { ok: false; problems: ItemProblem[] };

const MAX_REFERENCE_ATTEMPTS = 5;

/**
 * Places an order in a single Firestore transaction. Prices and availability
 * are read from the database at this moment; the browser's figures are only
 * used to detect that something changed, never to set what is charged.
 *
 * The idempotency key is the order's document ID, so a double tap or a
 * network retry returns the original order instead of creating a second one.
 */
export async function createOrder(
  db: Firestore,
  input: OrderInput,
  now: Date = new Date(),
  randomIndex: (n: number) => number = (n) => randomInt(n),
): Promise<CreateOrderResult> {
  const items = mergeItems(input.items);
  const orderRef = db.collection("orders").doc(input.idempotencyKey);

  return db.runTransaction(async (tx) => {
    const existing = await tx.get(orderRef);
    if (existing.exists) {
      const order = orderFromDoc(existing);
      return {
        ok: true,
        orderId: order.id,
        duplicate: true,
        receipt: {
          reference: order.reference,
          lines: order.lines,
          subtotal: order.subtotal,
          paymentMethod: order.payment.method,
          createdAt: order.createdAt,
        },
      };
    }

    const snaps = await tx.getAll(...items.map((item) => db.collection("products").doc(item.productId)));
    const problems: ItemProblem[] = [];
    const lines: OrderLine[] = [];

    snaps.forEach((snap, index) => {
      const item = items[index]!;
      if (!snap.exists) {
        problems.push({ productId: item.productId, kind: "missing" });
        return;
      }
      const product = productFromDoc(snap);
      if (product.status !== "ACTIVE") {
        problems.push({ productId: item.productId, kind: "missing" });
      } else if (!isOrderable(product.availability)) {
        problems.push({ productId: product.id, kind: "unavailable", name: product.name, availability: product.availability });
      } else if (product.unitPrice !== item.expectedUnitPrice) {
        problems.push({
          productId: product.id,
          kind: "price-changed",
          name: product.name,
          unit: product.unit,
          previousUnitPrice: item.expectedUnitPrice,
          currentUnitPrice: product.unitPrice,
        });
      } else if (item.quantity < product.minQuantity) {
        problems.push({ productId: product.id, kind: "below-minimum", name: product.name, unit: product.unit, minQuantity: product.minQuantity });
      } else {
        lines.push({
          productId: product.id,
          name: product.name,
          description: product.description,
          unit: product.unit,
          unitPrice: product.unitPrice,
          quantity: item.quantity,
          lineTotal: lineTotal(product.unitPrice, item.quantity),
        });
      }
    });

    if (problems.length > 0) return { ok: false, problems };

    let reference: string | null = null;
    for (let attempt = 0; attempt < MAX_REFERENCE_ATTEMPTS && reference === null; attempt++) {
      const candidate = generateOrderReference(now, randomIndex);
      const taken = await tx.get(db.collection("orderRefs").doc(candidate));
      if (!taken.exists) reference = candidate;
    }
    if (reference === null) throw new Error("Could not allocate a unique order reference.");

    const subtotal = orderSubtotal(lines);
    const createdAt = Timestamp.fromDate(now);

    tx.create(orderRef, {
      reference,
      status: "NEW",
      customer: input.customer,
      instructions: input.instructions,
      lines,
      subtotal,
      delivery: { arrangement: "", fee: null },
      totalDue: subtotal,
      payment: { method: input.paymentMethod, status: "UNPAID", paidAt: null },
      salesBucket: "PENDING",
      createdAt,
      updatedAt: createdAt,
      history: [{ at: createdAt, by: "customer", action: "Order placed", note: null }],
    });
    tx.create(db.collection("orderRefs").doc(reference), { orderId: orderRef.id, createdAt });
    // In-dashboard alert: the baseline notification that never depends on an outside service.
    tx.create(db.collection("notifications").doc(`${orderRef.id}_DASHBOARD`), {
      orderId: orderRef.id,
      reference,
      type: "NEW_ORDER",
      channel: "DASHBOARD",
      status: "SENT",
      read: false,
      error: null,
      createdAt,
      updatedAt: createdAt,
    });

    return {
      ok: true,
      orderId: orderRef.id,
      duplicate: false,
      receipt: { reference, lines, subtotal, paymentMethod: input.paymentMethod, createdAt: now.toISOString() },
    };
  });
}
