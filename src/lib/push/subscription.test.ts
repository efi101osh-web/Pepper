import { describe, expect, it } from "vitest";
import { deviceId } from "./device-id";
import { subscriptionSchema } from "./subscription";

const keys = { p256dh: "B".repeat(87), auth: "a".repeat(22) };

function accepts(endpoint: string): boolean {
  return subscriptionSchema.safeParse({ endpoint, keys }).success;
}

describe("subscriptionSchema", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc:def",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
    "https://wns2-par02p.notify.windows.com/w/?token=abc",
  ])("accepts %s", (endpoint) => {
    expect(accepts(endpoint)).toBe(true);
  });

  it.each([
    "http://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com.example.test/abc",
    "https://evilgoogleapis.com/abc",
    "https://fcm.googleapis.com:8443/abc",
    "https://user:pass@fcm.googleapis.com/abc",
    "https://169.254.169.254/latest/meta-data",
    "https://localhost/abc",
    "not an address",
  ])("refuses %s", (endpoint) => {
    expect(accepts(endpoint)).toBe(false);
  });

  it("refuses malformed keys", () => {
    const endpoint = "https://fcm.googleapis.com/fcm/send/abc";
    expect(subscriptionSchema.safeParse({ endpoint, keys: { ...keys, auth: "short" } }).success).toBe(false);
    expect(subscriptionSchema.safeParse({ endpoint }).success).toBe(false);
  });
});

describe("deviceId", () => {
  it("is the same on the server and in the browser for the same device", async () => {
    // SHA-256 of "abc", from the published standard.
    expect(await deviceId("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});
