import { describe, expect, it } from "vitest";
import type { Product } from "@/lib/domain/types";
import { summarizeCart } from "./cart-lines";

function product(id: string, unitPrice: number, overrides: Partial<Product> = {}): Product {
  return {
    id,
    name: id,
    description: "",
    unitPrice,
    unit: "kg",
    minQuantity: 1,
    availability: "AVAILABLE",
    status: "ACTIVE",
    image: null,
    sortOrder: 0,
    createdAt: "",
    updatedAt: "",
    ...overrides,
  };
}

const red = product("fresh-red-pepper", 4000);
const habanero = product("dehydrated-habanero-pepper", 5500);

describe("summarizeCart", () => {
  it("prices both products from the catalogue", () => {
    const summary = summarizeCart(
      [
        { productId: "fresh-red-pepper", quantity: 3 },
        { productId: "dehydrated-habanero-pepper", quantity: 2 },
      ],
      [red, habanero],
    );
    expect(summary.lines.map((l) => l.lineTotal)).toEqual([12000, 11000]);
    expect(summary.subtotal).toBe(23000);
    expect(summary.blocked).toBe(false);
  });

  it("uses the latest price, not anything stored in the cart", () => {
    const summary = summarizeCart([{ productId: "fresh-red-pepper", quantity: 10 }], [{ ...red, unitPrice: 4500 }]);
    expect(summary.subtotal).toBe(45000);
  });

  it("flags products that were removed or made unavailable and blocks checkout", () => {
    const summary = summarizeCart(
      [
        { productId: "fresh-red-pepper", quantity: 1 },
        { productId: "dehydrated-habanero-pepper", quantity: 1 },
        { productId: "gone", quantity: 1 },
      ],
      [red, { ...habanero, availability: "UNAVAILABLE" }],
    );
    expect(summary.lines.map((l) => l.problem)).toEqual([null, "unavailable", "missing"]);
    expect(summary.subtotal).toBe(4000);
    expect(summary.blocked).toBe(true);
  });

  it("allows low-stock products", () => {
    const summary = summarizeCart([{ productId: "fresh-red-pepper", quantity: 1 }], [{ ...red, availability: "LOW_STOCK" }]);
    expect(summary.blocked).toBe(false);
  });

  it("flags quantities below a raised minimum", () => {
    const summary = summarizeCart([{ productId: "fresh-red-pepper", quantity: 2 }], [{ ...red, minQuantity: 5 }]);
    expect(summary.lines[0]!.problem).toBe("below-minimum");
    expect(summary.blocked).toBe(true);
  });

  it("blocks an empty cart", () => {
    expect(summarizeCart([], [red]).blocked).toBe(true);
  });
});
