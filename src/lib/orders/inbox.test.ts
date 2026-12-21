import { describe, expect, it } from "vitest";
import { fixtureOrders } from "../fixtures/orders";
import { confirmedTotal } from "./totals";
import { renderTemplate, suggestedTemplate } from "./templates";
import { countByTab, matchesQuery, tabOf } from "./inbox";

const by = (n: string) => fixtureOrders.find((o) => o.number === n)!;

describe("inbox tabs", () => {
  it("puts every fixture order in exactly one tab", () => {
    const counts = countByTab(fixtureOrders);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(fixtureOrders.length);
  });
  it("sends an order with an unchecked proof to verification", () => {
    const o = fixtureOrders.find((x) => x.payments.some((p) => p.state === "submitted"))!;
    expect(tabOf(o)).toBe("verifikasi");
  });
  it("maps terminal states", () => {
    expect(tabOf({ status: "completed", payments: [] })).toBe("selesai");
    expect(tabOf({ status: "rejected", payments: [] })).toBe("batal");
    expect(tabOf({ status: "submitted", payments: [] })).toBe("baru");
  });
});

describe("matchesQuery", () => {
  const o = fixtureOrders[0]!;
  it("matches number, name and either phone format", () => {
    expect(matchesQuery(o, o.number.slice(-6))).toBe(true);
    expect(matchesQuery(o, o.customer.name.slice(0, 3).toUpperCase())).toBe(true);
    const local = "0" + o.customer.whatsapp.slice(2);
    expect(matchesQuery(o, local)).toBe(true);
    expect(matchesQuery(o, o.customer.whatsapp)).toBe(true);
  });
  it("rejects what does not match and ignores very short digit strings", () => {
    expect(matchesQuery(o, "zzzzzz")).toBe(false);
    expect(matchesQuery(o, "98")).toBe(false);
    expect(matchesQuery(o, "")).toBe(true);
  });
});

describe("confirmedTotal", () => {
  const items = fixtureOrders.flatMap((o) => o.items);
  const base = items[0]!;
  it("stays null while any item is unchecked", () => {
    expect(confirmedTotal([{ ...base, state: "pending" }])).toBeNull();
  });
  it("skips unavailable items and uses the changed price", () => {
    const total = confirmedTotal([
      { ...base, qty: 2, unitPrice: 100_000, state: "confirmed", confirmedUnitPrice: null },
      { ...base, qty: 1, unitPrice: 50_000, state: "price_changed", confirmedUnitPrice: 70_000 },
      { ...base, qty: 3, unitPrice: 999_000, state: "unavailable", confirmedUnitPrice: null },
    ]);
    expect(total).toBe(270_000);
  });
  it("subtracts the discount but never goes below zero", () => {
    expect(
      confirmedTotal([{ ...base, qty: 1, unitPrice: 10_000, state: "confirmed" }], 50_000),
    ).toBe(0);
  });
});

describe("templates", () => {
  const ctx = {
    name: "Rani Contoh",
    number: "JP-261220-014",
    statusUrl: "https://x.test/pesanan/abc",
    total: 1_000_000,
    remaining: 400_000,
    deadlineText: "Sen, 21 Des 18.00",
  };
  it("addresses the buyer by first name and always carries the order number", () => {
    const t = renderTemplate("awaiting_payment", ctx);
    expect(t.startsWith("Hai Rani,")).toBe(true);
    expect(t).toContain("(order JP-261220-014)");
    expect(t).toContain("sisa Rp400.000");
    expect(t).toContain("sebelum Sen, 21 Des 18.00");
  });
  it("includes the reason only when given", () => {
    expect(renderTemplate("payment_rejected", ctx)).toContain("belum bisa kami terima.");
    expect(renderTemplate("payment_rejected", { ...ctx, rejectReason: "buram" })).toContain(
      ": buram",
    );
  });
  it("suggests a template per status", () => {
    expect(suggestedTemplate("submitted", "unpaid")).toBe("order_received");
    expect(suggestedTemplate("awaiting_payment", "partial")).toBe("payment_reminder");
    expect(suggestedTemplate("cancelled", "unpaid")).toBe("cancelled");
  });
  it("never leaks a payment gateway or auto-charge wording", () => {
    for (const k of ["awaiting_payment", "payment_reminder"] as const)
      expect(renderTemplate(k, ctx).toLowerCase()).not.toMatch(/gateway|otomatis|virtual account/);
  });
});

void by;
