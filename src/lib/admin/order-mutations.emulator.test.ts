import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { createOrder } from "@/lib/orders/create-order";
import { orderInputSchema } from "@/lib/validation/order-input";
import { clearFirestore, putProduct, testDb } from "@/test/emulator";
import { changeOrderStatus, changePaymentStatus, updateDelivery } from "./order-mutations";

const db = testDb();
const OWNER = "owner@example.com";

async function placeOrder(): Promise<string> {
  const result = await createOrder(
    db,
    orderInputSchema.parse({
      idempotencyKey: randomUUID(),
      customer: { name: "Ada Bassey", phone: "08031234567", location: "Calabar" },
      paymentMethod: "BANK_TRANSFER",
      items: [{ productId: "fresh-red-pepper", quantity: 10, expectedUnitPrice: 4000 }],
    }),
  );
  if (!result.ok) throw new Error("setup order failed");
  return result.orderId;
}

async function read(orderId: string) {
  return (await db.collection("orders").doc(orderId).get()).data()!;
}

beforeEach(async () => {
  await clearFirestore();
  await putProduct(db, "fresh-red-pepper", { unitPrice: 4000 });
});

describe("order mutations", () => {
  it("confirms, processes and completes an order, recording history", async () => {
    const id = await placeOrder();
    expect((await changeOrderStatus(db, OWNER, id, "CONFIRMED", null)).ok).toBe(true);
    expect((await changeOrderStatus(db, OWNER, id, "PROCESSING", null)).ok).toBe(true);
    expect((await changeOrderStatus(db, OWNER, id, "COMPLETED", "Delivered to customer")).ok).toBe(true);
    const order = await read(id);
    expect(order.status).toBe("COMPLETED");
    expect(order.history).toHaveLength(4);
    expect(order.history[3]).toMatchObject({ by: OWNER, note: "Delivered to customer" });
  });

  it("refuses a transition the workflow does not allow", async () => {
    const id = await placeOrder();
    const result = await changeOrderStatus(db, OWNER, id, "COMPLETED", null);
    expect(result.ok).toBe(false);
    expect((await read(id)).status).toBe("NEW");
  });

  it("does not count an order as paid sales until payment is marked received", async () => {
    const id = await placeOrder();
    await changeOrderStatus(db, OWNER, id, "CONFIRMED", null);
    expect((await read(id)).salesBucket).toBe("PENDING");

    await changePaymentStatus(db, OWNER, id, "PAYMENT_PENDING");
    expect((await read(id)).salesBucket).toBe("PENDING");

    await changePaymentStatus(db, OWNER, id, "PAID");
    const paid = await read(id);
    expect(paid.salesBucket).toBe("PAID");
    expect(paid.payment.paidAt).not.toBeNull();
  });

  it("removes a cancelled order from both totals, and restores it when reopened", async () => {
    const id = await placeOrder();
    await changePaymentStatus(db, OWNER, id, "PAID");
    await changeOrderStatus(db, OWNER, id, "CANCELLED", "Customer cancelled");
    expect((await read(id)).salesBucket).toBe("NONE");
    await changeOrderStatus(db, OWNER, id, "AWAITING_CONFIRMATION", null);
    expect((await read(id)).salesBucket).toBe("PAID");
  });

  it("adds an agreed delivery fee to the total due without touching the product subtotal", async () => {
    const id = await placeOrder();
    const result = await updateDelivery(db, OWNER, id, "Rider to Marian Road, Tuesday", 1500);
    expect(result).toEqual({ ok: true, message: "Delivery saved. Total due is now ₦41,500." });
    const order = await read(id);
    expect(order.subtotal).toBe(40000);
    expect(order.totalDue).toBe(41500);
    expect(order.delivery).toEqual({ arrangement: "Rider to Marian Road, Tuesday", fee: 1500 });

    await updateDelivery(db, OWNER, id, "Customer collects", null);
    expect((await read(id)).totalDue).toBe(40000);
  });

  it("reports a missing order", async () => {
    expect((await changeOrderStatus(db, OWNER, randomUUID(), "CONFIRMED", null)).ok).toBe(false);
  });
});
