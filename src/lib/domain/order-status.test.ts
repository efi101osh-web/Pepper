import { describe, expect, it } from "vitest";
import { ORDER_STATUS } from "./types";
import { ALLOWED_TRANSITIONS, canTransition, nextStatuses } from "./order-status";

describe("order status transitions", () => {
  it("defines transitions for every status", () => {
    for (const status of ORDER_STATUS) {
      expect(ALLOWED_TRANSITIONS[status]).toBeDefined();
    }
  });

  it("lets the owner confirm or decline a new order", () => {
    expect(canTransition("NEW", "CONFIRMED")).toBe(true);
    expect(canTransition("NEW", "AWAITING_CONFIRMATION")).toBe(true);
    expect(canTransition("NEW", "CANCELLED")).toBe(true);
  });

  it("moves forward through processing to completion", () => {
    expect(canTransition("CONFIRMED", "PROCESSING")).toBe(true);
    expect(canTransition("PROCESSING", "COMPLETED")).toBe(true);
    expect(canTransition("CONFIRMED", "COMPLETED")).toBe(true);
  });

  it("does not jump a new order straight to completed", () => {
    expect(canTransition("NEW", "COMPLETED")).toBe(false);
    expect(canTransition("NEW", "PROCESSING")).toBe(false);
  });

  it("allows reopening a cancelled or completed order to correct a mistake", () => {
    expect(canTransition("CANCELLED", "AWAITING_CONFIRMATION")).toBe(true);
    expect(canTransition("COMPLETED", "PROCESSING")).toBe(true);
  });

  it("never 'transitions' to the same status", () => {
    for (const status of ORDER_STATUS) {
      expect(canTransition(status, status)).toBe(false);
    }
  });

  it("never returns to NEW", () => {
    for (const status of ORDER_STATUS) {
      expect(nextStatuses(status)).not.toContain("NEW");
    }
  });
});
