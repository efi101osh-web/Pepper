import { describe, expect, it } from "vitest";
import { formatNaira, formatQuantity } from "./format";

describe("formatNaira", () => {
  it("formats whole naira with grouping", () => {
    expect(formatNaira(4000)).toBe("₦4,000");
    expect(formatNaira(40000)).toBe("₦40,000");
    expect(formatNaira(1250000)).toBe("₦1,250,000");
    expect(formatNaira(0)).toBe("₦0");
  });
});

describe("formatQuantity", () => {
  it("joins quantity and unit", () => {
    expect(formatQuantity(10, "kg")).toBe("10 kg");
    expect(formatQuantity(1200, "kg")).toBe("1,200 kg");
  });
});
