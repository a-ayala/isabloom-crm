import { describe, expect, it } from "vitest";
import { finalBalancePence, readyToInvoice } from "./index";

const grove = {
  schedule: { startDate: "2026-09-03", everyDays: 14 },
  skipped: [],
  perVisitPence: 18000,
  billing: "monthly" as const,
};

describe("contract billing", () => {
  it("offers each finished month not yet invoiced, priced per visit", () => {
    const invoices = [
      { kind: "monthly" as const, status: "paid" as const, period: "2026-09" },
      { kind: "monthly" as const, status: "paid" as const, period: "2026-10" },
    ];
    expect(readyToInvoice(grove, invoices, "2026-12-02")).toEqual([
      { kind: "monthly", period: "2026-11", visits: ["2026-11-12", "2026-11-26"], amountPence: 36000 },
    ]);
  });

  it("still invoices a moved visit, in the month it moved to", () => {
    const moved = { ...grove, schedule: { ...grove.schedule, moves: [{ from: "2026-11-12", to: "2026-11-16" }] } };
    expect(readyToInvoice(moved, [], "2026-12-02").at(-1)).toEqual({
      kind: "monthly", period: "2026-11", visits: ["2026-11-16", "2026-11-26"], amountPence: 36000,
    });
  });
});

describe("per-visit contract billing", () => {
  it("offers each past visit without an invoice, ignoring voided invoices", () => {
    const larkfield = {
      schedule: { startDate: "2026-11-03", everyDays: 14 },
      skipped: ["2026-11-17"],
      perVisitPence: 9500,
      billing: "per_visit" as const,
    };
    const invoices = [
      { kind: "visit" as const, status: "paid" as const, visitDate: "2026-11-03" },
      { kind: "visit" as const, status: "void" as const, visitDate: "2026-12-01" },
    ];
    expect(readyToInvoice(larkfield, invoices, "2026-12-02")).toEqual([
      { kind: "visit", visitDate: "2026-12-01", amountPence: 9500 },
    ]);
  });
});

describe("wedding final balance", () => {
  it("is the wedding value less every deposit invoiced", () => {
    const invoices = [
      { kind: "deposit" as const, status: "paid" as const, amountPence: 100000 },
      { kind: "deposit" as const, status: "sent" as const, amountPence: 20000 },
      { kind: "deposit" as const, status: "void" as const, amountPence: 50000 },
    ];
    expect(finalBalancePence(480000, invoices)).toBe(360000);
  });
});
