import { describe, expect, it } from "vitest";
import { checkNewInvoice, checkTakesProposal, jobActions, reopen } from "./index";

describe("what a job allows", () => {
  it("lets an open wedding move stage, be lost, take a proposal, a day plan and a deposit or final balance", () => {
    expect(jobActions({ type: "wedding", stage: "Proposal" })).toEqual({
      stages: ["Enquiry", "Consultation", "Proposal", "Deposit taken & booked", "Final details", "Done"],
      canMarkLost: true,
      canReopen: false,
      takesProposal: true,
      takesDayPlan: true,
      takesConsultations: true,
      invoiceKinds: ["deposit", "final"],
    });
  });

  it("can't lose a job at its last stage, and only reopens a lost one", () => {
    expect(jobActions({ type: "event", stage: "Done" })).toMatchObject({ canMarkLost: false, canReopen: false });
    expect(jobActions({ type: "event", stage: "Quoted", lostReason: "budget" })).toMatchObject({ stages: null, canMarkLost: false, canReopen: true });
    expect(() => reopen({ type: "event", stage: "Quoted" })).toThrow("This event isn't lost.");
  });

  it("gives a one-off order no stages, no proposal and only a one-off invoice", () => {
    expect(jobActions({ type: "order", stage: null })).toEqual({
      stages: null,
      canMarkLost: false,
      canReopen: false,
      takesProposal: false,
      takesDayPlan: false,
      takesConsultations: false,
      invoiceKinds: ["one_off"],
    });
    expect(() => checkTakesProposal({ type: "order", stage: null })).toThrow("A one-off order doesn't take a proposal.");
    expect(() => checkTakesProposal({ type: "event", stage: "Enquiry" })).not.toThrow();
  });

  it("gives a contract a proposal and monthly or per-visit invoices, but no day plan", () => {
    expect(jobActions({ type: "contract", stage: "Active" })).toMatchObject({ takesProposal: true, takesDayPlan: false, invoiceKinds: ["monthly", "visit"] });
  });
});

describe("a new invoice", () => {
  const contract = { type: "contract" as const, stage: "Active" };
  const ready = [
    { kind: "monthly" as const, period: "2026-11", visits: ["2026-11-12", "2026-11-26"], amountPence: 36000 },
  ];

  it("must be a kind the job takes, for more than nothing", () => {
    expect(() => checkNewInvoice({ type: "order", stage: null }, { kind: "deposit", amountPence: 5000 }, [])).toThrow("A one-off order doesn't take that kind of invoice.");
    expect(() => checkNewInvoice({ type: "order", stage: null }, { kind: "one_off", amountPence: 0 }, [])).toThrow("The amount must be more than zero.");
    expect(() => checkNewInvoice({ type: "order", stage: null }, { kind: "one_off", amountPence: 6500 }, [])).not.toThrow();
  });

  it("covers only visits still ready to invoice, so a second click doesn't invoice them twice", () => {
    expect(() => checkNewInvoice(contract, { kind: "monthly", amountPence: 36000, period: "2026-11" }, ready)).not.toThrow();
    expect(() => checkNewInvoice(contract, { kind: "monthly", amountPence: 36000, period: "2026-10" }, ready)).toThrow("Those visits are already invoiced.");
    expect(() => checkNewInvoice(contract, { kind: "visit", amountPence: 9500, visitDate: "2026-11-12" }, ready)).toThrow("That visit is already invoiced.");
    expect(() => checkNewInvoice(contract, { kind: "monthly", amountPence: 36000 }, ready)).not.toThrow();
  });
});
