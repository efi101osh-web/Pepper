// Integration tests that run against the local Firebase emulator.
// Start it first with `npm run emulators`, then run `npm run test:emulator`.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./src/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.emulator.test.ts"],
    env: {
      FIREBASE_PROJECT_ID: "demo-tebenom-test",
      FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
      FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
      METADATA_SERVER_DETECTION: "none",
    },
    fileParallelism: false,
  },
});
