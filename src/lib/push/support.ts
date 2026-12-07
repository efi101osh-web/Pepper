export type AlertSupport = "ready" | "install-first" | "unsupported";

/** Whether this browser can show an alert while the dashboard is closed. */
export function alertSupport(browser: {
  userAgent: string;
  maxTouchPoints: number;
  canReceiveAlerts: boolean;
  openedFromHomeScreen: boolean;
}): AlertSupport {
  if (browser.canReceiveAlerts) return "ready";
  // Apple allows alerts only from a site that was added to the home screen.
  const isIPad = /Macintosh/.test(browser.userAgent) && browser.maxTouchPoints > 1;
  const isApplePhone = isIPad || /iPhone|iPad|iPod/.test(browser.userAgent);
  return isApplePhone && !browser.openedFromHomeScreen ? "install-first" : "unsupported";
}
