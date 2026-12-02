import { describe, expect, it } from "vitest";
import { businessSummary, jobState, suggestInvoice } from "./index";

const jobs = [
  { id: "w1", type: "wedding" as const, stage: "Deposit taken & booked", valuePence: 480000 },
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
  const s = businessSummary({ jobs, invoices }, "2026-12-02", 3);

  it("totals what was paid in the last 30 days, and every unpaid invoice including overdue ones", () => {
    expect(s.paidLast30DaysPence).toBe(50000);
    expect(s.unpaid.totalPence).toBe(66000);
    expect(s.unpaid.invoices).toHaveLength(2);
  });

  it("counts booked weddings still to come, and open weddings by stage", () => {
    expect(s.bookedWeddings).toEqual({ count: 1, valuePence: 480000 });
    expect(s.weddingPipeline.find((r) => r.stage === "Proposal")).toEqual({ stage: "Proposal", count: 1, valuePence: 300000 });
  });

  it("splits paid money by month and job type, oldest first", () => {
    expect(s.paidByMonth.map((m) => [m.month, m.totalPence])).toEqual([["2026-10", 36000], ["2026-11", 50000], ["2026-12", 0]]);
    expect(s.paidByMonth[1]!.byType.wedding).toBe(50000);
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

  it("suggests the contract's billing kind, and a one-off invoice for the value of anything else", () => {
    expect(suggestInvoice({ type: "contract", billing: "per_visit" }, [])).toMatchObject({ kinds: ["monthly", "visit"], kind: "visit" });
    expect(suggestInvoice({ type: "order", valuePence: 6500 }, [])).toMatchObject({ kinds: ["one_off"], amountPence: 6500 });
  });
});
