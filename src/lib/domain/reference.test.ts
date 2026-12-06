import { describe, expect, it } from "vitest";
import { REFERENCE_ALPHABET, generateOrderReference } from "./reference";

describe("generateOrderReference", () => {
  it("uses the Lagos calendar date and a 4-character code", () => {
    // 23:30 UTC on 5 Dec is 00:30 on 6 Dec in Lagos (UTC+1)
    const date = new Date("2026-12-05T23:30:00Z");
    const ref = generateOrderReference(date, () => 0);
    expect(ref).toBe("261206-2222");
  });

  it("only uses unambiguous characters", () => {
    expect(REFERENCE_ALPHABET).not.toMatch(/[01IO]/);
    let i = 0;
    const ref = generateOrderReference(new Date("2026-12-06T10:00:00Z"), () => i++ % REFERENCE_ALPHABET.length);
    expect(ref).toMatch(/^\d{6}-[2-9A-HJ-NP-Z]{4}$/);
  });
});
