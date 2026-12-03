import { describe, expect, it } from "vitest";
import { bookedWeddingFacts, gap, takesSnapshot, type WeddingInput } from "./facts";

const job: WeddingInput["job"] = {
  id: "w1",
  type: "wedding",
  stage: "Deposit taken & booked",
  date: "2030-06-15",
  venue: "Kew Gardens",
  valuePence: 480000,
  budgetPence: 400000,
  createdAt: "2029-09-01T10:00:00.000Z",
};

const proposal = {
  status: "accepted",
  sentOn: "2029-10-01",
  depositPercent: 25,
  fees: [{ label: "Travel", pricePence: 5000 }],
  sections: [
    { title: "Bridal bouquet", description: "", options: [{ label: "Bouquet", description: "", pricePence: 15000 }], chosen: null },
    { title: "Arch", description: "", options: [{ label: "Full", description: "", pricePence: 90000 }, { label: "Half", description: "", pricePence: 50000 }], chosen: null },
    { title: "Palette", description: "Peach and cream", options: [], chosen: null },
  ],
};

describe("insights on booked weddings", () => {
  it("snapshots a wedding once its deposit is taken, and not before", () => {
    expect(takesSnapshot({ ...job, stage: "Proposal" }, "2030-01-01", false)).toBe(false);
    expect(takesSnapshot(job, "2030-01-01", false)).toBe(true);
    expect(takesSnapshot({ ...job, stage: "Final details" }, "2030-01-01", true)).toBe(true);
  });

  it("leaves out lost weddings and other kinds of job", () => {
    expect(takesSnapshot({ ...job, lostReason: "budget" }, "2030-01-01", false)).toBe(false);
    expect(takesSnapshot({ ...job, type: "event", stage: "Booked" }, "2030-01-01", false)).toBe(false);
  });

  it("stops a week after the day, but always takes a first snapshot", () => {
    expect(takesSnapshot({ ...job, stage: "Done" }, "2030-06-22", true)).toBe(true);
    expect(takesSnapshot({ ...job, stage: "Done" }, "2030-06-23", true)).toBe(false);
    expect(takesSnapshot({ ...job, stage: "Done" }, "2031-01-01", false)).toBe(true);
  });

  it("compares the budget with what was proposed and what was agreed", () => {
    const facts = bookedWeddingFacts({
      job,
      proposal,
      invoices: [
        { kind: "deposit", status: "paid", amountPence: 120000, paidAt: "2029-11-10T09:00:00.000Z" },
        { kind: "final", status: "draft", amountPence: 360000 },
      ],
    });
    expect(facts.budgetPence).toBe(400000);
    expect(facts.proposedPence).toBe(20000);
    expect(facts.proposedVsBudget).toEqual({ pence: -380000, percent: -95 });
    expect(facts.valueVsBudget).toEqual({ pence: 80000, percent: 20 });
    expect(facts.proposal).toEqual({
      status: "accepted",
      sections: [
        { title: "Bridal bouquet", pricePence: 15000, options: 1 },
        { title: "Arch", pricePence: null, options: 2 },
        { title: "Palette", pricePence: 0, options: 0 },
      ],
      feesPence: 5000,
      undecided: 1,
    });
    expect(facts.money).toEqual({ invoicedPence: 120000, paidPence: 120000, depositPaidPence: 120000 });
    expect(facts.timeline).toEqual({
      enquiredOn: "2029-09-01",
      proposalSentOn: "2029-10-01",
      depositPaidOn: "2029-11-10",
      daysEnquiryToDeposit: 70,
      daysDepositToWedding: 217,
    });
  });

  it("records what it doesn't know as null rather than guessing", () => {
    const facts = bookedWeddingFacts({ job: { ...job, budgetPence: null }, invoices: [], proposal: null });
    expect(facts.proposedPence).toBeNull();
    expect(facts.proposedVsBudget).toBeNull();
    expect(facts.proposal).toBeNull();
    expect(facts.timeline.depositPaidOn).toBeNull();
  });

  it("gives a gap as pence and a percentage of the first amount", () => {
    expect(gap(400000, 450000)).toEqual({ pence: 50000, percent: 12.5 });
    expect(gap(0, 100)).toEqual({ pence: 100, percent: null });
    expect(gap(null, 100)).toBeNull();
  });
});
