import { describe, expect, it } from "vitest";
import { TimeoutError, withTimeout } from "./with-timeout";

describe("withTimeout", () => {
  it("returns the result when the work finishes in time", async () => {
    await expect(withTimeout(Promise.resolve("done"), 50)).resolves.toBe("done");
  });

  it("passes on the original failure", async () => {
    await expect(withTimeout(Promise.reject(new Error("broken")), 50)).rejects.toThrow("broken");
  });

  it("gives up on work that never finishes", async () => {
    await expect(withTimeout(new Promise(() => {}), 20)).rejects.toBeInstanceOf(TimeoutError);
  });

  it("does not raise an unhandled error when the work fails after the time limit", async () => {
    const late = new Promise((_, reject) => setTimeout(() => reject(new Error("late")), 30));
    await expect(withTimeout(late, 5)).rejects.toBeInstanceOf(TimeoutError);
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
});
