import { describe, expect, it } from "vitest";
import { businessSettingsSchema, notificationSettingsSchema, settingsFieldErrors } from "./settings-input";

const valid = {
  businessName: "  Tebenom Foods ",
  tagline: "Pepper by the kilogram",
  description: "",
  flavourNote: "",
  location: "Calabar",
  phone: "",
  whatsapp: "",
  email: "",
  paymentInstructions: "",
};

describe("businessSettingsSchema", () => {
  it("trims text and keeps empty optional contacts empty", () => {
    const result = businessSettingsSchema.parse(valid);
    expect(result.businessName).toBe("Tebenom Foods");
    expect(result.phone).toBe("");
    expect(result.email).toBe("");
  });

  it("stores phone numbers in international form", () => {
    const result = businessSettingsSchema.parse({ ...valid, phone: "0803 123 4567", whatsapp: "+234 803 123 4567" });
    expect(result.phone).toBe("+2348031234567");
    expect(result.whatsapp).toBe("+2348031234567");
  });

  it("rejects an invalid phone number with a field message", () => {
    const result = businessSettingsSchema.safeParse({ ...valid, phone: "12345" });
    expect(result.success).toBe(false);
    if (!result.success) expect(settingsFieldErrors(result.error).phone).toMatch(/valid phone/);
  });

  it("requires a business name", () => {
    const result = businessSettingsSchema.safeParse({ ...valid, businessName: " " });
    expect(result.success).toBe(false);
    if (!result.success) expect(settingsFieldErrors(result.error).businessName).toBe("Enter the business name.");
  });

  it("lower-cases a valid email and rejects an invalid one", () => {
    expect(businessSettingsSchema.parse({ ...valid, email: " Orders@Example.com " }).email).toBe("orders@example.com");
    expect(businessSettingsSchema.safeParse({ ...valid, email: "not-an-email" }).success).toBe(false);
  });

  it("limits long text", () => {
    const result = businessSettingsSchema.safeParse({ ...valid, tagline: "x".repeat(121) });
    expect(result.success).toBe(false);
  });
});

describe("notificationSettingsSchema", () => {
  it("normalises the alert number", () => {
    expect(notificationSettingsSchema.parse({ notificationPhone: "08031234567", notificationEmail: "" })).toEqual({
      notificationPhone: "+2348031234567",
      notificationEmail: "",
    });
  });

  it("rejects a landline-style number", () => {
    expect(notificationSettingsSchema.safeParse({ notificationPhone: "01234567890", notificationEmail: "" }).success).toBe(false);
  });
});
