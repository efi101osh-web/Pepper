import { describe, expect, it } from "vitest";
import { formatPhoneForDisplay, normalizePhone, whatsappLink } from "./phone";

describe("normalizePhone", () => {
  it("normalizes Nigerian phone formats to E.164", () => {
    expect(normalizePhone("08031234567")).toBe("+2348031234567");
    expect(normalizePhone("0803 123 4567")).toBe("+2348031234567");
    expect(normalizePhone("0803-123-4567")).toBe("+2348031234567");
    expect(normalizePhone("2348031234567")).toBe("+2348031234567");
    expect(normalizePhone("+234 803 123 4567")).toBe("+2348031234567");
    expect(normalizePhone("+234 (0) 803 123 4567")).toBe("+2348031234567");
    expect(normalizePhone("07061234567")).toBe("+2347061234567");
    expect(normalizePhone("09121234567")).toBe("+2349121234567");
  });

  it("keeps valid international numbers", () => {
    expect(normalizePhone("+44 7700 900123")).toBe("+447700900123");
  });

  it("rejects junk", () => {
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("hello")).toBeNull();
    expect(normalizePhone("0803123456")).toBeNull(); // too short
    expect(normalizePhone("080312345678")).toBeNull(); // too long
    expect(normalizePhone("01234567890")).toBeNull(); // not a mobile prefix
    expect(normalizePhone("+12")).toBeNull();
  });
});

describe("formatPhoneForDisplay", () => {
  it("shows Nigerian numbers the way people write them locally", () => {
    expect(formatPhoneForDisplay("+2348031234567")).toBe("0803 123 4567");
  });

  it("leaves other numbers in international form", () => {
    expect(formatPhoneForDisplay("+447700900123")).toBe("+447700900123");
  });
});

describe("whatsappLink", () => {
  it("builds a click-to-chat link from an E.164 number", () => {
    expect(whatsappLink("+2348031234567")).toBe("https://wa.me/2348031234567");
  });
});
