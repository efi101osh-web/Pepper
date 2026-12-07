import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

/**
 * Netlify's servers do not let older-style modules load newer-style (ESM-only)
 * ones, which local Node does. The "jwks-rsa" override in package.json keeps
 * Firebase loading there, and web-push stays on version 3 because version 4 has
 * the same problem. This fails if an update brings it back.
 */
describe("server packages on Netlify", () => {
  it.each(["firebase-admin/app", "firebase-admin/auth", "firebase-admin/firestore", "web-push"])("loads %s", (entry) => {
    const load = () =>
      execFileSync(process.execPath, ["--no-experimental-require-module", "-e", `require("${entry}")`], {
        stdio: "pipe",
      });
    expect(load).not.toThrow();
  });
});
