// Shows new-order alerts on the owner's phone or computer, even when the
// dashboard is closed. It is installed when they turn on alerts in the dashboard.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let alert = {};
  try {
    alert = event.data.json();
  } catch {
    // Browsers insist that every message shows something, so fall through.
  }
  event.waitUntil(
    self.registration.showNotification(alert.title || "New order", {
      body: alert.body || "Open the dashboard to see it.",
      icon: "/icons/icon-192.png",
      tag: alert.tag,
      // Make a sound even when this replaces an alert that is still showing.
      renotify: Boolean(alert.tag),
      requireInteraction: true,
      data: { path: alert.path },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openDashboard(event.notification.data?.path));
});

function isDashboard(url) {
  return url.origin === self.location.origin && (url.pathname === "/admin" || url.pathname.startsWith("/admin/"));
}

async function openDashboard(path) {
  let url = new URL(path || "/admin/orders", self.location.origin);
  if (!isDashboard(url)) url = new URL("/admin/orders", self.location.origin);

  const pages = await self.clients.matchAll({ type: "window" });
  const dashboard = pages.find((page) => isDashboard(new URL(page.url)));
  if (dashboard) {
    const opened = await dashboard.navigate(url.href).catch(() => null);
    if (opened) return opened.focus();
  }
  return self.clients.openWindow(url.href);
}
