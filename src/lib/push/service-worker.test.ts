import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

/** Runs public/admin-sw.js with a stand-in for the browser's service worker globals. */
function loadWorker(openPages: string[] = []) {
  const handlers: Record<string, (event: unknown) => void> = {};
  const pages = openPages.map((url) => {
    const page = { url, focus: vi.fn(), navigate: vi.fn() };
    page.navigate.mockResolvedValue(page);
    return page;
  });
  const self = {
    location: { origin: "https://shop.example.test" },
    addEventListener: (type: string, handler: (event: unknown) => void) => {
      handlers[type] = handler;
    },
    skipWaiting: vi.fn(),
    registration: { showNotification: vi.fn().mockResolvedValue(undefined) },
    clients: {
      claim: vi.fn(),
      matchAll: vi.fn().mockResolvedValue(pages),
      openWindow: vi.fn().mockResolvedValue(null),
    },
  };
  runInNewContext(readFileSync("public/admin-sw.js", "utf8"), { self, URL });

  async function fire(type: string, event: object) {
    let work: unknown;
    handlers[type]!({ ...event, waitUntil: (promise: unknown) => (work = promise) });
    await work;
  }
  return { self, pages, fire };
}

const tap = (path: unknown) => ({ notification: { close: vi.fn(), data: { path } } });

describe("admin-sw.js", () => {
  it("shows the alert it was sent", async () => {
    const { self, fire } = loadWorker();
    await fire("push", {
      data: { json: () => ({ title: "New order: ₦8,000", body: "Ada", path: "/admin/orders/1", tag: "1" }) },
    });
    expect(self.registration.showNotification).toHaveBeenCalledWith(
      "New order: ₦8,000",
      expect.objectContaining({ body: "Ada", tag: "1", data: { path: "/admin/orders/1" } }),
    );
  });

  it("makes a sound again when a second alert replaces the first", async () => {
    const { self, fire } = loadWorker();
    await fire("push", { data: { json: () => ({ title: "Test", tag: "test" }) } });
    expect(self.registration.showNotification).toHaveBeenCalledWith("Test", expect.objectContaining({ renotify: true }));
  });

  it("still shows something when the message cannot be read", async () => {
    const { self, fire } = loadWorker();
    await fire("push", {
      data: {
        json: () => {
          throw new Error("bad");
        },
      },
    });
    // Browsers refuse to show an alert that asks to make a sound again but has no tag.
    expect(self.registration.showNotification).toHaveBeenCalledWith(
      "New order",
      expect.objectContaining({ tag: undefined, renotify: false }),
    );
  });

  it("opens the order when tapped", async () => {
    const { self, fire } = loadWorker(["https://shop.example.test/products"]);
    await fire("notificationclick", tap("/admin/orders/1"));
    expect(self.clients.openWindow).toHaveBeenCalledWith("https://shop.example.test/admin/orders/1");
  });

  it("reuses a dashboard that is already open", async () => {
    const { self, pages, fire } = loadWorker(["https://shop.example.test/admin/settings"]);
    await fire("notificationclick", tap("/admin/orders/1"));
    expect(pages[0]!.navigate).toHaveBeenCalledWith("https://shop.example.test/admin/orders/1");
    expect(pages[0]!.focus).toHaveBeenCalled();
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it.each(["https://elsewhere.example.test/admin", "//elsewhere.example.test/admin", "/products", undefined])(
    "never leaves the dashboard (%s)",
    async (path) => {
      const { self, fire } = loadWorker();
      await fire("notificationclick", tap(path));
      expect(self.clients.openWindow).toHaveBeenCalledWith("https://shop.example.test/admin/orders");
    },
  );
});
