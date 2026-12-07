import { describe, expect, it } from "vitest";
import { alertSupport } from "./support";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1";
const MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36";

const browser = { userAgent: ANDROID, maxTouchPoints: 5, canReceiveAlerts: false, openedFromHomeScreen: false };

describe("alertSupport", () => {
  it("is ready when the browser can receive alerts", () => {
    expect(alertSupport({ ...browser, canReceiveAlerts: true })).toBe("ready");
  });

  it("asks iPhone and iPad owners to add the dashboard to their home screen first", () => {
    expect(alertSupport({ ...browser, userAgent: IPHONE })).toBe("install-first");
    // An iPad says it is a Mac, but Macs have no touch screen.
    expect(alertSupport({ ...browser, userAgent: MAC })).toBe("install-first");
  });

  it("does not send them round in circles when an installed dashboard still cannot", () => {
    expect(alertSupport({ ...browser, userAgent: IPHONE, openedFromHomeScreen: true })).toBe("unsupported");
  });

  it("is unsupported elsewhere", () => {
    expect(alertSupport(browser)).toBe("unsupported");
    expect(alertSupport({ ...browser, userAgent: MAC, maxTouchPoints: 0 })).toBe("unsupported");
  });
});
