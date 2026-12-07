import { describe, expect, it } from "vitest";
import type { Order } from "@/lib/domain/types";
import { newOrderAlert } from "./message";

const order: Order = {
  id: "7f3c1a52-9b1e-4d8a-a6f2-3c4d5e6f7a8b",
  reference: "261206-K7Q4",
  status: "NEW",
  customer: { name: "Ada Bassey", phone: "+2348031234567", location: "Marian Road, Calabar" },
  instructions: "Call before delivery",
  lines: [
    {
      productId: "fresh-red-pepper",
      name: "Fresh red pepper",
      description: "",
      unit: "kg",
      unitPrice: 4000,
      quantity: 10,
      lineTotal: 40000,
    },
    {
      productId: "dehydrated-habanero-pepper",
      name: "Dehydrated habanero pepper",
      description: "",
      unit: "kg",
      unitPrice: 5500,
      quantity: 2,
      lineTotal: 11000,
    },
  ],
  subtotal: 51000,
  delivery: { arrangement: "", fee: null },
  totalDue: 51000,
  payment: { method: "BANK_TRANSFER", status: "UNPAID", paidAt: null },
  salesBucket: "PENDING",
  createdAt: "2026-12-06T13:05:00.000Z",
  updatedAt: "2026-12-06T13:05:00.000Z",
  history: [],
};

describe("newOrderAlert", () => {
  it("contains everything the owner needs to act on the order", () => {
    const { subject, text } = newOrderAlert(order);
    expect(subject).toBe("New order 261206-K7Q4 – ₦51,000");
    expect(text).toBe(
      [
        "New order 261206-K7Q4",
        "Ada Bassey, 0803 123 4567",
        "Fresh red pepper: 10 kg x ₦4,000 = ₦40,000",
        "Dehydrated habanero pepper: 2 kg x ₦5,500 = ₦11,000",
        "Subtotal: ₦51,000 (delivery to be agreed)",
        "Location: Marian Road, Calabar",
        "Payment: Bank transfer",
        "Placed: 6 Dec 2026, 14:05",
        "Instructions: Call before delivery",
      ].join("\n"),
    );
  });

  it("keeps the customer's phone number and address off the lock screen", () => {
    expect(newOrderAlert(order).device).toEqual({
      title: "New order: ₦51,000",
      body: "Ada Bassey\n10 kg Fresh red pepper, 2 kg Dehydrated habanero pepper",
      path: "/admin/orders/7f3c1a52-9b1e-4d8a-a6f2-3c4d5e6f7a8b",
      tag: "7f3c1a52-9b1e-4d8a-a6f2-3c4d5e6f7a8b",
    });
  });

  it("keeps a long order within what a phone alert can carry", () => {
    const long = { ...order, lines: Array.from({ length: 20 }, () => ({ ...order.lines[0]!, name: "ọ".repeat(80) })) };
    expect(newOrderAlert(long).device.body.length).toBeLessThanOrEqual(300);
  });
});
