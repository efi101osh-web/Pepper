import { describe, expect, it } from "vitest";
import { clientIp } from "./client-ip";

describe("clientIp", () => {
  it("trusts Netlify's address over one the visitor can make up", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.9", "x-nf-client-connection-ip": "198.51.100.7" });
    expect(clientIp(headers)).toBe("198.51.100.7");
  });

  it("uses the first forwarded address when not on Netlify", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 198.51.100.7" }))).toBe("203.0.113.9");
  });

  it("groups visitors with no known address together", () => {
    expect(clientIp(new Headers())).toBe("unknown");
  });
});
