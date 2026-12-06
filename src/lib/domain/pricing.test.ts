import { describe, expect, it } from "vitest";
import { lineTotal, orderSubtotal, salesBucketFor, totalDue } from "./pricing";

describe("lineTotal", () => {
  it("multiplies the unit price by whole kilograms", () => {
    expect(lineTotal(4000, 10)).toBe(40000);
    expect(lineTotal(5500, 1)).toBe(5500);
  });

  it("rejects fractional, zero or negative quantities", () => {
    expect(() => lineTotal(4000, 1.5)).toThrow();
    expect(() => lineTotal(4000, 0)).toThrow();
    expect(() => lineTotal(4000, -2)).toThrow();
  });

  it("rejects non-integer or negative prices", () => {
    expect(() => lineTotal(4000.5, 1)).toThrow();
    expect(() => lineTotal(-1, 1)).toThrow();
  });
});

describe("orderSubtotal", () => {
  it("adds line totals across products", () => {
    // 2 kg dehydrated habanero + 3 kg fresh red pepper
    expect(orderSubtotal([{ lineTotal: 11000 }, { lineTotal: 12000 }])).toBe(23000);
  });

  it("is zero for no lines", () => {
    expect(orderSubtotal([])).toBe(0);
  });
});

describe("totalDue", () => {
  it("adds an agreed delivery fee", () => {
    expect(totalDue(23000, 1500)).toBe(24500);
  });

  it("treats an unagreed fee as nothing yet", () => {
    expect(totalDue(23000, null)).toBe(23000);
  });
});

describe("salesBucketFor", () => {
  it("counts paid, active orders as paid sales", () => {
    expect(salesBucketFor("CONFIRMED", "PAID")).toBe("PAID");
    expect(salesBucketFor("COMPLETED", "PAID")).toBe("PAID");
  });

  it("counts unpaid or pending orders as pending, never as revenue", () => {
    expect(salesBucketFor("NEW", "UNPAID")).toBe("PENDING");
    expect(salesBucketFor("CONFIRMED", "PAYMENT_PENDING")).toBe("PENDING");
  });

  it("leaves cancelled orders out of both totals", () => {
    expect(salesBucketFor("CANCELLED", "UNPAID")).toBe("NONE");
    expect(salesBucketFor("CANCELLED", "PAID")).toBe("NONE");
  });
});
