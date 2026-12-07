import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createOrder } from "@/lib/orders/create-order";
import { saveDevice } from "@/lib/push/devices";
import { clearFirestore, putProduct, testDb } from "@/test/emulator";
import { dispatchOrderNotifications } from "./dispatch";
import { phoneAlerts } from "./phone-alerts";

const db = testDb();

async function placeOrder(): Promise<string> {
  const result = await createOrder(db, {
    idempotencyKey: randomUUID(),
    customer: { name: "Ada Bassey", phone: "+2348031234567", location: "Marian Road, Calabar" },
    instructions: "",
    paymentMethod: "CASH",
    items: [{ productId: "red", quantity: 2, expectedUnitPrice: 4000 }],
  });
  if (!result.ok) throw new Error("The test order was refused.");
  return result.orderId;
}

async function record(orderId: string) {
  return (await db.collection("notifications").doc(`${orderId}_PHONE`).get()).data();
}

async function addPhone() {
  await db.collection("admins").doc("owner").set({ email: "owner@example.test" });
  await saveDevice(db, "owner", {
    endpoint: "https://fcm.googleapis.com/fcm/send/phone",
    keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
  });
}

beforeEach(async () => {
  await clearFirestore();
  await putProduct(db, "red", { name: "Fresh red pepper" });
});

describe("a new order", () => {
  it("alerts the owner's phone, once", async () => {
    await addPhone();
    const orderId = await placeOrder();
    const send = vi.fn().mockResolvedValue(undefined);

    await dispatchOrderNotifications(orderId, db, [phoneAlerts(send)]);
    await dispatchOrderNotifications(orderId, db, [phoneAlerts(send)]);

    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]![2]).toEqual({
      title: "New order: ₦8,000",
      body: "Ada Bassey\n2 kg Fresh red pepper",
      path: `/admin/orders/${orderId}`,
      tag: orderId,
    });
    expect((await record(orderId))?.status).toBe("SENT");
  });

  it("is recorded as skipped when no phone has alerts on", async () => {
    const orderId = await placeOrder();
    await dispatchOrderNotifications(orderId, db, [phoneAlerts(vi.fn())]);
    expect((await record(orderId))?.status).toBe("SKIPPED");
  });

  it("is recorded as failed when no phone could be reached", async () => {
    await addPhone();
    const orderId = await placeOrder();
    await dispatchOrderNotifications(orderId, db, [phoneAlerts(vi.fn().mockRejectedValue(new Error("down")))]);
    expect((await record(orderId))?.status).toBe("FAILED");
  });
});
