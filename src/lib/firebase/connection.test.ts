import { describe, expect, it } from "vitest";
import { firebaseConnection } from "./connection";

const account = {
  FIREBASE_PROJECT_ID: "example-shop",
  FIREBASE_CLIENT_EMAIL: "server@example-shop.test",
  FIREBASE_PRIVATE_KEY: "first line\\nsecond line\\n",
};

describe("firebaseConnection", () => {
  it("restores the line breaks in the private key", () => {
    expect(firebaseConnection(account)).toEqual({
      projectId: "example-shop",
      serviceAccount: { clientEmail: "server@example-shop.test", privateKey: "first line\nsecond line\n" },
    });
  });

  it("accepts a private key pasted with its surrounding quotes", () => {
    const pasted = { ...account, FIREBASE_PRIVATE_KEY: ' "first line\\nsecond line\\n" ' };
    expect(firebaseConnection(pasted).serviceAccount?.privateKey).toBe("first line\nsecond line\n");
  });

  it("uses the emulator without a key for a demo project", () => {
    const local = { FIREBASE_PROJECT_ID: "demo-shop", FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080" };
    expect(firebaseConnection(local)).toEqual({ projectId: "demo-shop", serviceAccount: null });
  });

  it("refuses the database emulator on a real project", () => {
    expect(() => firebaseConnection({ ...account, FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080" })).toThrow(/emulator/);
  });

  it("refuses the sign-in emulator on a real project", () => {
    expect(() => firebaseConnection({ ...account, FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099" })).toThrow(/emulator/);
  });

  it("names the settings that are missing", () => {
    expect(() => firebaseConnection({})).toThrow("FIREBASE_PROJECT_ID is not set.");
    expect(() => firebaseConnection({ ...account, FIREBASE_PRIVATE_KEY: "" })).toThrow(/FIREBASE_PRIVATE_KEY/);
  });
});
