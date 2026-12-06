import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { clearFirestore, putProduct, testDb } from "@/test/emulator";
import { orderInputSchema, type OrderInput } from "@/lib/validation/order-input";
import { createOrder } from "./create-order";

const db = testDb();

function input(items: OrderInput["items"], key = randomUUID()): OrderInput {
  return orderInputSchema.parse({
    idempotencyKey: key,
    customer: { name: "Ada Bassey", phone: "0803 123 4567", location: "Marian Road, Calabar" },
    paymentMethod: "BANK_TRANSFER",
    items,
  });
}

beforeEach(async () => {
  await clearFirestore();
  await putProduct(db, "fresh-red-pepper", { name: "Fresh red pepper", unitPrice: 4000 });
  await putProduct(db, "dehydrated-habanero-pepper", { name: "Dehydrated habanero pepper", unitPrice: 5500 });
});

describe("createOrder", () => {
  it("stores an order with both products, server prices and a reference", async () => {
    const result = await createOrder(
      db,
      input([
        { productId: "fresh-red-pepper", quantity: 10, expectedUnitPrice: 4000 },
        { productId: "dehydrated-habanero-pepper", quantity: 2, expectedUnitPrice: 5500 },
      ]),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.duplicate).toBe(false);
    expect(result.receipt.subtotal).toBe(51000);
    expect(result.receipt.reference).toMatch(/^\d{6}-[2-9A-HJ-NP-Z]{4}$/);

    const stored = (await db.collection("orders").doc(result.orderId).get()).data()!;
    expect(stored.status).toBe("NEW");
    expect(stored.payment).toEqual({ method: "BANK_TRANSFER", status: "UNPAID", paidAt: null });
    expect(stored.salesBucket).toBe("PENDING");
    expect(stored.customer.phone).toBe("+2348031234567");
    expect(stored.lines).toHaveLength(2);
    expect(stored.lines[0]).toMatchObject({ name: "Fresh red pepper", unitPrice: 4000, quantity: 10, lineTotal: 40000 });

    const ref = await db.collection("orderRefs").doc(result.receipt.reference).get();
    expect(ref.data()?.orderId).toBe(result.orderId);
    const alert = await db.collection("notifications").doc(`${result.orderId}_DASHBOARD`).get();
    expect(alert.data()).toMatchObject({ type: "NEW_ORDER", read: false });
  });

  it("same idempotency key returns existing order instead of a second one", async () => {
    const key = randomUUID();
    const items = [{ productId: "fresh-red-pepper", quantity: 1, expectedUnitPrice: 4000 }];
    const first = await createOrder(db, input(items, key));
    const second = await createOrder(db, input(items, key));
    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;
    expect(second.duplicate).toBe(true);
    expect(second.receipt.reference).toBe(first.receipt.reference);
    expect((await db.collection("orders").get()).size).toBe(1);
  });

  it("rejects stale expected price and reports the current one", async () => {
    // The customer saw ₦3,000 (or tampered with the request); the price is ₦4,000.
    const result = await createOrder(db, input([{ productId: "fresh-red-pepper", quantity: 5, expectedUnitPrice: 3000 }]));
    expect(result).toEqual({
      ok: false,
      problems: [
        {
          productId: "fresh-red-pepper",
          kind: "price-changed",
          name: "Fresh red pepper",
          unit: "kg",
          previousUnitPrice: 3000,
          currentUnitPrice: 4000,
        },
      ],
    });
    expect((await db.collection("orders").get()).size).toBe(0);
  });

  it("rejects unavailable products but accepts low stock", async () => {
    await putProduct(db, "fresh-red-pepper", { name: "Fresh red pepper", availability: "UNAVAILABLE" });
    await putProduct(db, "dehydrated-habanero-pepper", { unitPrice: 5500, availability: "LOW_STOCK" });

    const blocked = await createOrder(db, input([{ productId: "fresh-red-pepper", quantity: 1, expectedUnitPrice: 4000 }]));
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.problems[0]).toMatchObject({ kind: "unavailable" });

    const allowed = await createOrder(
      db,
      input([{ productId: "dehydrated-habanero-pepper", quantity: 1, expectedUnitPrice: 5500 }]),
    );
    expect(allowed.ok).toBe(true);
  });

  it("rejects inactive, archived or unknown products", async () => {
    await putProduct(db, "fresh-red-pepper", { status: "INACTIVE" });
    await putProduct(db, "dehydrated-habanero-pepper", { unitPrice: 5500, status: "ARCHIVED" });
    const result = await createOrder(
      db,
      input([
        { productId: "fresh-red-pepper", quantity: 1, expectedUnitPrice: 4000 },
        { productId: "dehydrated-habanero-pepper", quantity: 1, expectedUnitPrice: 5500 },
        { productId: "green-pepper", quantity: 1, expectedUnitPrice: 100 },
      ]),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.problems.map((p) => p.kind)).toEqual(["missing", "missing", "missing"]);
  });

  it("merges repeated lines for the same product", async () => {
    const result = await createOrder(
      db,
      input([
        { productId: "fresh-red-pepper", quantity: 2, expectedUnitPrice: 4000 },
        { productId: "fresh-red-pepper", quantity: 3, expectedUnitPrice: 4000 },
      ]),
    );
    expect(result.ok && result.receipt.lines).toEqual([
      expect.objectContaining({ productId: "fresh-red-pepper", quantity: 5, lineTotal: 20000 }),
    ]);
  });

  it("keeps the original price on the order after the product price changes", async () => {
    const result = await createOrder(db, input([{ productId: "fresh-red-pepper", quantity: 10, expectedUnitPrice: 4000 }]));
    if (!result.ok) throw new Error("order failed");
    await db.collection("products").doc("fresh-red-pepper").update({ unitPrice: 4500, name: "Renamed pepper" });
    const stored = (await db.collection("orders").doc(result.orderId).get()).data()!;
    expect(stored.lines[0]).toMatchObject({ name: "Fresh red pepper", unitPrice: 4000, lineTotal: 40000 });
    expect(stored.subtotal).toBe(40000);
  });

  it("retries the reference when one is already taken", async () => {
    let calls = 0;
    // First reference "…-2222" is taken; the second attempt uses "…-3333".
    const sequence = (n: number) => (calls++ < 4 ? 0 : 1 % n);
    const first = await createOrder(
      db,
      input([{ productId: "fresh-red-pepper", quantity: 1, expectedUnitPrice: 4000 }]),
      new Date("2026-12-06T10:00:00Z"),
      () => 0,
    );
    const second = await createOrder(
      db,
      input([{ productId: "fresh-red-pepper", quantity: 1, expectedUnitPrice: 4000 }]),
      new Date("2026-12-06T10:00:00Z"),
      sequence,
    );
    expect(first.ok && first.receipt.reference).toBe("261206-2222");
    expect(second.ok && second.receipt.reference).toBe("261206-3333");
  });
});
