import { describe, expect, it } from "vitest";
import { checkContractJob, checkNewInvoice, checkPriceTyped, checkTakesProposal, checkTakesQuote, jobActions, reopen } from "./index";

describe("what a job allows", () => {
  it("lets an open wedding move stage, be lost, take a proposal, plan its day and take a deposit or final balance", () => {
    expect(jobActions({ type: "wedding", stage: "Proposal" })).toEqual({
      stages: ["Enquiry", "Consultation", "Proposal", "Deposit taken & booked", "Final details", "Done"],
      canMarkLost: true,
      canReopen: false,
      takesProposal: true,
      takesQuotes: false,
      priceTyped: false,
      takesDay: true,
      takesConsultations: true,
      invoiceKinds: ["deposit", "final"],
    });
  });

  it("can't lose a job at its last stage, and only reopens a lost one", () => {
    expect(jobActions({ type: "event", stage: "Done" })).toMatchObject({ canMarkLost: false, canReopen: false });
    expect(jobActions({ type: "event", stage: "Quoted", lostReason: "budget" })).toMatchObject({ stages: null, canMarkLost: false, canReopen: true });
    expect(() => reopen({ type: "event", stage: "Quoted" })).toThrow("This event isn't lost.");
  });

  it("gives a one-off order no stages, quotes or a typed value, and only a one-off invoice", () => {
    expect(jobActions({ type: "order", stage: null })).toEqual({
      stages: null,
      canMarkLost: false,
      canReopen: false,
      takesProposal: false,
      takesQuotes: true,
      priceTyped: true,
      takesDay: false,
      takesConsultations: false,
      invoiceKinds: ["one_off"],
    });
  });

  it("prices a wedding with its proposal and everything else with quotes", () => {
    expect(() => checkTakesProposal({ type: "event", stage: "Enquiry" })).toThrow("An event is priced with a quote, not a proposal.");
    expect(() => checkTakesQuote({ type: "wedding", stage: "Enquiry" })).toThrow("A wedding is priced with its proposal, not a quote.");
    expect(() => checkTakesQuote({ type: "contract", stage: "Enquiry" })).not.toThrow();
    expect(jobActions({ type: "event", stage: "Quoted" })).toMatchObject({ takesQuotes: true, priceTyped: false, takesDay: true });
  });

  it("gives a contract quotes, a typed price per visit and monthly or per-visit invoices, but no day to plan", () => {
    expect(jobActions({ type: "contract", stage: "Active" })).toMatchObject({ takesQuotes: true, priceTyped: true, takesDay: false, invoiceKinds: ["monthly", "visit"] });
  });
});

describe("prices and contract jobs", () => {
  it("lets only a one-off order or a contract have its price typed", () => {
    expect(() => checkPriceTyped({ type: "wedding", stage: "Enquiry" })).toThrow("A wedding's value comes from its accepted proposal.");
    expect(() => checkPriceTyped({ type: "event", stage: "Enquiry" })).toThrow("An event's value comes from its accepted quote.");
    expect(() => checkPriceTyped({ type: "order", stage: null })).not.toThrow();
    expect(() => checkPriceTyped({ type: "contract", stage: "Active" })).not.toThrow();
  });

  it("attaches only an event or one-off order of the same client to a contract", () => {
    expect(() => checkContractJob({ type: "event", clientId: "c1" }, { clientId: "c1" })).not.toThrow();
    expect(() => checkContractJob({ type: "wedding", clientId: "c1" }, { clientId: "c1" })).toThrow("Only an event or a one-off order can be part of a contract.");
    expect(() => checkContractJob({ type: "order", clientId: "c2" }, { clientId: "c1" })).toThrow("That contract is for another client.");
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
