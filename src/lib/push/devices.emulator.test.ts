import webPush from "web-push";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearFirestore, testDb } from "@/test/emulator";
import { listDeviceIds, removeDevice, saveDevice, sendToDevice, sendToEveryone } from "./devices";
import { pushKeys } from "./keys";

const db = testDb();
const alert = { title: "Title", body: "Body", path: "/admin", tag: "tag" };

function subscription(name: string) {
  return {
    endpoint: `https://fcm.googleapis.com/fcm/send/${name}`,
    keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) },
  };
}

function pushError(statusCode: number) {
  return new webPush.WebPushError("refused", statusCode, {}, "", "https://fcm.googleapis.com/");
}

beforeEach(async () => {
  await clearFirestore();
  await db.collection("admins").doc("owner").set({ email: "owner@example.test" });
});

describe("alert devices", () => {
  it("keeps one record however often a device is saved", async () => {
    const first = await saveDevice(db, "owner", subscription("phone"));
    const second = await saveDevice(db, "owner", subscription("phone"));
    expect(second).toBe(first);
    expect(await listDeviceIds(db, "owner")).toEqual([first]);
  });

  it("lists and removes only the admin's own devices", async () => {
    const phone = await saveDevice(db, "owner", subscription("phone"));
    await removeDevice(db, "someone-else", phone);
    expect(await listDeviceIds(db, "someone-else")).toEqual([]);
    expect(await listDeviceIds(db, "owner")).toEqual([phone]);
    await removeDevice(db, "owner", phone);
    expect(await listDeviceIds(db, "owner")).toEqual([]);
  });

  it("will not send a test to another admin's device", async () => {
    const phone = await saveDevice(db, "owner", subscription("phone"));
    const send = vi.fn();
    expect(await sendToDevice(db, "someone-else", phone, alert, send)).toBe("gone");
    expect(send).not.toHaveBeenCalled();
  });
});

describe("sendToEveryone", () => {
  it("sends to every device", async () => {
    await saveDevice(db, "owner", subscription("phone"));
    await saveDevice(db, "owner", subscription("laptop"));
    const send = vi.fn().mockResolvedValue(undefined);
    expect(await sendToEveryone(db, alert, send)).toEqual({ sent: 2, failed: 0 });
    expect(send.mock.calls.map(([, device]) => device.endpoint).sort()).toEqual([
      subscription("laptop").endpoint,
      subscription("phone").endpoint,
    ]);
    expect(send.mock.calls[0]![2]).toEqual(alert);
  });

  it.each([404, 410])("forgets a device that has gone (%i)", async (status) => {
    await saveDevice(db, "owner", subscription("old"));
    const phone = await saveDevice(db, "owner", subscription("phone"));
    const send = vi.fn(async (_keys: unknown, device: { endpoint: string }) => {
      if (device.endpoint.endsWith("old")) throw pushError(status);
    });
    expect(await sendToEveryone(db, alert, send)).toEqual({ sent: 1, failed: 0 });
    expect(await listDeviceIds(db, "owner")).toEqual([phone]);
  });

  it("keeps a device after a temporary failure", async () => {
    const phone = await saveDevice(db, "owner", subscription("phone"));
    const send = vi.fn().mockRejectedValue(pushError(503));
    expect(await sendToEveryone(db, alert, send)).toEqual({ sent: 0, failed: 1 });
    expect(await listDeviceIds(db, "owner")).toEqual([phone]);
  });

  it("stops sending to someone whose dashboard access was removed", async () => {
    await saveDevice(db, "former-helper", subscription("theirs"));
    const send = vi.fn();
    expect(await sendToEveryone(db, alert, send)).toEqual({ sent: 0, failed: 0 });
    expect(send).not.toHaveBeenCalled();
    expect(await listDeviceIds(db, "former-helper")).toEqual([]);
  });
});

describe("pushKeys", () => {
  it("are made once and then kept, or every phone would stop receiving", async () => {
    const [first, second] = await Promise.all([pushKeys(db), pushKeys(db)]);
    expect(first.publicKey).toHaveLength(87);
    expect(second).toEqual(first);
    expect(await pushKeys(db)).toEqual(first);
  });
});
