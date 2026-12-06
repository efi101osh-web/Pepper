import { describe, expect, it } from "vitest";
import { productInputSchema, slugify } from "./product-input";

const valid = {
  name: "Fresh red pepper",
  description: "Sold by the kilogram.",
  unitPrice: "4,000",
  unit: "kg",
  minQuantity: "1",
  availability: "LOW_STOCK",
  onSale: "yes",
};

describe("productInputSchema", () => {
  it("accepts prices typed with commas or the naira sign", () => {
    for (const unitPrice of ["4000", "4,000", "₦4,000", " ₦ 4,000 "]) {
      const result = productInputSchema.safeParse({ ...valid, unitPrice });
      expect(result.success && result.data.unitPrice).toBe(4000);
    }
  });

  it("rejects kobo, negative, zero or text prices", () => {
    for (const unitPrice of ["4000.50", "-4000", "0", "four thousand", ""]) {
      expect(productInputSchema.safeParse({ ...valid, unitPrice }).success).toBe(false);
    }
  });

  it("maps the on-sale switch and availability", () => {
    const result = productInputSchema.parse({ ...valid, onSale: "no" });
    expect(result.onSale).toBe(false);
    expect(result.availability).toBe("LOW_STOCK");
  });

  it("rejects a zero minimum quantity", () => {
    expect(productInputSchema.safeParse({ ...valid, minQuantity: "0" }).success).toBe(false);
  });
});

describe("slugify", () => {
  it("makes a readable URL id", () => {
    expect(slugify("Dried Ata Rodo (Big)")).toBe("dried-ata-rodo-big");
    expect(slugify("  Ẹ̀gúsí  ")).toBe("egusi");
    expect(slugify("!!!")).toBe("product");
  });
});
