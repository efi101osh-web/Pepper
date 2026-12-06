import { describe, expect, it } from "vitest";
import { mergeItems, orderInputSchema, toFieldErrors } from "./order-input";

const valid = {
  idempotencyKey: "7f3c1a52-9b1e-4d8a-a6f2-3c4d5e6f7a8b",
  customer: { name: "Ada Bassey", phone: "0803 123 4567", location: "Marian Road, Calabar" },
  instructions: "",
  paymentMethod: "BANK_TRANSFER",
  items: [{ productId: "fresh-red-pepper", quantity: 10, expectedUnitPrice: 4000 }],
};

describe("orderInputSchema", () => {
  it("accepts a complete order and normalizes the phone", () => {
    const result = orderInputSchema.safeParse(valid);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.customer.phone).toBe("+2348031234567");
  });

  it("defaults missing instructions to empty", () => {
    const result = orderInputSchema.safeParse({ ...valid, instructions: undefined });
    expect(result.success && result.data.instructions).toBe("");
  });

  it("rejects quantities below 1 kg or fractional kilograms", () => {
    for (const quantity of [0, -1, 0.5, 1.5]) {
      const result = orderInputSchema.safeParse({
        ...valid,
        items: [{ ...valid.items[0], quantity }],
      });
      expect(result.success).toBe(false);
    }
  });

  it("rejects an empty cart", () => {
    const result = orderInputSchema.safeParse({ ...valid, items: [] });
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error).items).toBe("Your cart is empty.");
  });

  it("rejects unknown payment methods", () => {
    expect(orderInputSchema.safeParse({ ...valid, paymentMethod: "CARD" }).success).toBe(false);
  });

  it("reports a clear message for a bad phone number", () => {
    const result = orderInputSchema.safeParse({
      ...valid,
      customer: { ...valid.customer, phone: "12345" },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(toFieldErrors(result.error)["customer.phone"]).toMatch(/valid phone number/);
    }
  });

  it("rejects blank names and locations after trimming", () => {
    const result = orderInputSchema.safeParse({
      ...valid,
      customer: { ...valid.customer, name: "   ", location: "  " },
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = toFieldErrors(result.error);
      expect(errors["customer.name"]).toBeDefined();
      expect(errors["customer.location"]).toBeDefined();
    }
  });

  it("rejects a missing or malformed idempotency key", () => {
    expect(orderInputSchema.safeParse({ ...valid, idempotencyKey: "abc" }).success).toBe(false);
  });
});

describe("mergeItems", () => {
  it("combines repeated products into one line", () => {
    const merged = mergeItems([
      { productId: "a", quantity: 2, expectedUnitPrice: 100 },
      { productId: "b", quantity: 1, expectedUnitPrice: 200 },
      { productId: "a", quantity: 3, expectedUnitPrice: 100 },
    ]);
    expect(merged).toEqual([
      { productId: "a", quantity: 5, expectedUnitPrice: 100 },
      { productId: "b", quantity: 1, expectedUnitPrice: 200 },
    ]);
  });
});
