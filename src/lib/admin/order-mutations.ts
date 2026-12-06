import "server-only";
import { FieldValue, Timestamp, type Firestore } from "firebase-admin/firestore";
import { orderFromDoc } from "@/lib/data/converters";
import { canTransition, ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL } from "@/lib/domain/order-status";
import { salesBucketFor, totalDue } from "@/lib/domain/pricing";
import type { OrderStatus, PaymentStatus } from "@/lib/domain/types";
import { formatNaira } from "@/lib/format";

/**
 * Changes the owner makes to an order. Each runs in a transaction, re-checks
 * the order's current state, keeps the dashboard totals field (`salesBucket`)
 * in step, and appends to the order's history. Callers check the admin
 * session first; `by` is the admin's email for the history.
 */

export type MutationResult = { ok: true; message: string } | { ok: false; message: string };

const MISSING: MutationResult = { ok: false, message: "This order could not be found. It may have been removed." };

function historyEntry(by: string, action: string, note: string | null) {
  return FieldValue.arrayUnion({ at: Timestamp.now(), by, action, note });
}

export async function changeOrderStatus(
  db: Firestore,
  by: string,
  orderId: string,
  to: OrderStatus,
  note: string | null,
): Promise<MutationResult> {
  const ref = db.collection("orders").doc(orderId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return MISSING;
    const order = orderFromDoc(snap);
    if (!canTransition(order.status, to)) {
      return {
        ok: false,
        message: `This order is now "${ORDER_STATUS_LABEL[order.status]}", so it can't be changed to "${ORDER_STATUS_LABEL[to]}". The page has been refreshed.`,
      };
    }
    tx.update(ref, {
      status: to,
      salesBucket: salesBucketFor(to, order.payment.status),
      updatedAt: Timestamp.now(),
      history: historyEntry(by, `Status changed from ${ORDER_STATUS_LABEL[order.status]} to ${ORDER_STATUS_LABEL[to]}`, note),
    });
    return { ok: true, message: `Order marked "${ORDER_STATUS_LABEL[to]}".` };
  });
}

export async function changePaymentStatus(
  db: Firestore,
  by: string,
  orderId: string,
  status: PaymentStatus,
): Promise<MutationResult> {
  const ref = db.collection("orders").doc(orderId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return MISSING;
    const order = orderFromDoc(snap);
    if (order.payment.status === status) return { ok: true, message: "Payment status unchanged." };
    tx.update(ref, {
      "payment.status": status,
      "payment.paidAt": status === "PAID" ? Timestamp.now() : null,
      salesBucket: salesBucketFor(order.status, status),
      updatedAt: Timestamp.now(),
      history: historyEntry(
        by,
        `Payment changed from ${PAYMENT_STATUS_LABEL[order.payment.status]} to ${PAYMENT_STATUS_LABEL[status]}`,
        status === "PAID" ? `Total received: ${formatNaira(order.totalDue)}` : null,
      ),
    });
    return { ok: true, message: `Payment marked "${PAYMENT_STATUS_LABEL[status]}".` };
  });
}

export async function updateDelivery(
  db: Firestore,
  by: string,
  orderId: string,
  arrangement: string,
  fee: number | null,
): Promise<MutationResult> {
  const ref = db.collection("orders").doc(orderId);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return MISSING;
    const order = orderFromDoc(snap);
    const newTotal = totalDue(order.subtotal, fee);
    tx.update(ref, {
      delivery: { arrangement, fee },
      totalDue: newTotal,
      updatedAt: Timestamp.now(),
      history: historyEntry(
        by,
        "Delivery details updated",
        [arrangement || null, fee === null ? "Delivery fee: not set" : `Delivery fee: ${formatNaira(fee)}`]
          .filter(Boolean)
          .join(". "),
      ),
    });
    return { ok: true, message: `Delivery saved. Total due is now ${formatNaira(newTotal)}.` };
  });
}
