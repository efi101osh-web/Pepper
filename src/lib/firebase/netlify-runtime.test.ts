import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

/**
 * Netlify's servers do not let older-style modules load newer-style (ESM-only)
 * ones, which local Node does. The "jwks-rsa" override in package.json keeps
 * Firebase loading there; this fails if an update brings the problem back.
 */
describe("firebase-admin on Netlify", () => {
  it.each(["app", "auth", "firestore"])("loads firebase-admin/%s", (entry) => {
    const load = () =>
      execFileSync(process.execPath, ["--no-experimental-require-module", "-e", `require("firebase-admin/${entry}")`], {
        stdio: "pipe",
      });
    expect(load).not.toThrow();
  });
});
