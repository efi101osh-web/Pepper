import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "./site-url";

describe("siteUrl", () => {
  beforeEach(() => {
    vi.stubEnv("SITE_URL", "");
    vi.stubEnv("URL", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("uses the address Netlify gives the site", () => {
    vi.stubEnv("URL", "https://example-shop.netlify.app");
    expect(siteUrl().href).toBe("https://example-shop.netlify.app/");
  });

  it("always links to the secure address", () => {
    vi.stubEnv("URL", "http://www.example.com");
    expect(siteUrl().href).toBe("https://www.example.com/");
  });

  it("prefers an address set by hand", () => {
    vi.stubEnv("URL", "https://example-shop.netlify.app");
    vi.stubEnv("SITE_URL", "https://www.example.com");
    expect(siteUrl().href).toBe("https://www.example.com/");
  });

  it("ignores a URL variable that is not a web address", () => {
    vi.stubEnv("URL", "something-else");
    expect(siteUrl().href).toBe("http://localhost:3000/");
  });
});
