import { describe, expect, it } from "vitest";
import { businessSummary, jobState, suggestInvoice } from "./index";

const jobs = [
  { id: "w1", type: "wedding" as const, stage: "Deposit taken & booked", valuePence: 480000, date: "2027-06-12" },
  { id: "w5", type: "wedding" as const, stage: "Final details", valuePence: 250000, date: "2026-11-28" },
  { id: "w2", type: "wedding" as const, stage: "Proposal", valuePence: 300000 },
  { id: "w3", type: "wedding" as const, stage: "Proposal", lostReason: "budget" as const, valuePence: 200000 },
  { id: "w4", type: "wedding" as const, stage: "Done", valuePence: 390000 },
  { id: "c1", type: "contract" as const, stage: "Active" },
];
const invoices = [
  { jobId: "w1", kind: "deposit" as const, status: "paid" as const, amountPence: 50000, paidAt: "2026-11-20T10:00:00Z" },
  { jobId: "c1", kind: "monthly" as const, status: "paid" as const, amountPence: 36000, paidAt: "2026-10-07" },
  { jobId: "c1", kind: "monthly" as const, status: "sent" as const, amountPence: 36000, dueOn: "2026-11-21" },
  { jobId: "w2", kind: "deposit" as const, status: "sent" as const, amountPence: 30000, dueOn: "2026-12-20" },
  { jobId: "w2", kind: "deposit" as const, status: "draft" as const, amountPence: 99999 },
];

describe("business summary", () => {
  const s = businessSummary({ jobs, invoices }, "2026-12-02");

  it("totals what was paid in the last 30 days, and every unpaid invoice including overdue ones", () => {
    expect(s.paidLast30DaysPence).toBe(50000);
    expect(s.unpaid.totalPence).toBe(66000);
    expect(s.unpaid.invoices).toHaveLength(2);
  });

  it("counts booked weddings still to come, leaving out ones whose day has passed", () => {
    expect(s.bookedWeddings).toEqual({ count: 1, valuePence: 480000 });
  });

  it("counts the last 30 days as today and the 29 days before it", () => {
    const paidOn = (paidAt: string) => [{ jobId: "w1", kind: "deposit" as const, status: "paid" as const, amountPence: 100, paidAt }];
    expect(businessSummary({ jobs, invoices: paidOn("2026-11-03") }, "2026-12-02").paidLast30DaysPence).toBe(100);
    expect(businessSummary({ jobs, invoices: paidOn("2026-11-02T23:00:00Z") }, "2026-12-02").paidLast30DaysPence).toBe(0);
  });
});

describe("job state", () => {
  it("shows the stage, or lost with where and why, or for one-off orders whether the date has passed", () => {
    expect(jobState({ type: "wedding", stage: "Proposal" }, "2026-12-02")).toEqual({ kind: "stage", stage: "Proposal" });
    expect(jobState({ type: "wedding", stage: "Proposal", lostReason: "no_reply" }, "2026-12-02")).toEqual({ kind: "lost", stage: "Proposal", reason: "no_reply" });
    expect(jobState({ type: "order", stage: null, date: "2026-12-01" }, "2026-12-02")).toEqual({ kind: "done" });
    expect(jobState({ type: "order", stage: null, date: "2026-12-02" }, "2026-12-02")).toEqual({ kind: "upcoming" });
  });
});

describe("suggested next invoice", () => {
  it("suggests a typed deposit for a wedding, then the final balance less deposits", () => {
    expect(suggestInvoice({ type: "wedding", valuePence: 480000 }, [])).toMatchObject({ kind: "deposit", amountPence: null, finalBalancePence: 480000 });
    const withDeposit = [{ kind: "deposit" as const, status: "paid" as const, amountPence: 50000 }];
    expect(suggestInvoice({ type: "wedding", valuePence: 480000 }, withDeposit)).toMatchObject({ kind: "final", amountPence: 430000, hasFinal: false });
  });

  it("never suggests a negative final balance, and suggests no amount once a final invoice exists", () => {
    const overDeposited = [{ kind: "deposit" as const, status: "paid" as const, amountPence: 500000 }];
    expect(suggestInvoice({ type: "wedding", valuePence: 480000 }, overDeposited)).toMatchObject({ kind: "final", amountPence: 0, finalBalancePence: 0 });
    const withFinal = [
      { kind: "deposit" as const, status: "paid" as const, amountPence: 50000 },
      { kind: "final" as const, status: "sent" as const, amountPence: 430000 },
    ];
    expect(suggestInvoice({ type: "wedding", valuePence: 480000 }, withFinal)).toMatchObject({ kind: "final", amountPence: null, hasFinal: true });
  });

  it("suggests the contract's billing kind, and a one-off invoice for the value of anything else", () => {
    expect(suggestInvoice({ type: "contract", billing: "per_visit" }, [])).toMatchObject({ kinds: ["monthly", "visit"], kind: "visit" });
    expect(suggestInvoice({ type: "order", valuePence: 6500 }, [])).toMatchObject({ kinds: ["one_off"], amountPence: 6500 });
  });
});
