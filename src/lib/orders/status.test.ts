import { describe, expect, it } from "vitest";
import {
  ORDER_STATUSES,
  buyerCanCancel,
  buyerCanUploadProof,
  buyerStepIndex,
  canMoveStatus,
  isTerminal,
  nextStatuses,
} from "./status";

describe("order status machine", () => {
  it("allows the happy path in order", () => {
    const path = [
      "submitted",
      "stock_checked",
      "awaiting_payment",
      "paid",
      "purchased",
      "packed",
      "ready",
      "delivered",
      "completed",
    ] as const;
    for (let i = 0; i < path.length - 1; i++)
      expect(canMoveStatus(path[i]!, path[i + 1]!)).toBe(true);
  });
  it("never leaves a terminal state", () => {
    for (const s of ["completed", "cancelled", "rejected"] as const) {
      expect(isTerminal(s)).toBe(true);
      expect(nextStatuses(s)).toHaveLength(0);
    }
  });
  it("refuses jumps and going backwards", () => {
    expect(canMoveStatus("submitted", "completed")).toBe(false);
    expect(canMoveStatus("paid", "stock_checked")).toBe(false);
    expect(canMoveStatus("awaiting_payment", "rejected")).toBe(false);
  });
  it("every non-terminal status can be cancelled except delivered", () => {
    for (const s of ORDER_STATUSES) {
      if (isTerminal(s) || s === "delivered") continue;
      expect(canMoveStatus(s, "cancelled")).toBe(true);
    }
  });
  it("buyer cancels only before paying", () => {
    expect(buyerCanCancel("submitted", "unpaid")).toBe(true);
    expect(buyerCanCancel("awaiting_payment", "unpaid")).toBe(true);
    expect(buyerCanCancel("awaiting_payment", "partial")).toBe(false);
    expect(buyerCanCancel("paid", "paid")).toBe(false);
  });
  it("buyer uploads proof only while payment is open", () => {
    expect(buyerCanUploadProof("awaiting_payment", "unpaid")).toBe(true);
    expect(buyerCanUploadProof("awaiting_payment", "partial")).toBe(true);
    expect(buyerCanUploadProof("submitted", "unpaid")).toBe(false);
    expect(buyerCanUploadProof("awaiting_payment", "paid")).toBe(false);
  });
  it("maps statuses to timeline steps", () => {
    expect(buyerStepIndex("submitted")).toBe(1);
    expect(buyerStepIndex("awaiting_payment")).toBe(2);
    expect(buyerStepIndex("ready")).toBe(4);
    expect(buyerStepIndex("completed")).toBe(6);
  });
});
