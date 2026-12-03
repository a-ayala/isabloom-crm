import { describe, expect, it } from "vitest";
import { checkInvoiceAmount, expectedIncome, finalBalancePence, revenue, suggestInvoice, unbilled, type MoneyInvoice } from "./index";

const inv = (kind: MoneyInvoice["kind"], status: MoneyInvoice["status"], amountPence: number): MoneyInvoice => ({ kind, status, amountPence });

describe("the final balance", () => {
  it("is the value less everything already invoiced, voided invoices aside", () => {
    expect(finalBalancePence(400000, [inv("deposit", "paid", 40000), inv("deposit", "void", 99999)])).toBe(360000);
    expect(finalBalancePence(400000, [inv("deposit", "sent", 40000), inv("extra", "draft", 5000)])).toBe(355000);
  });

  it("is never below nothing", () => {
    expect(finalBalancePence(30000, [inv("deposit", "paid", 40000)])).toBe(0);
  });
});

describe("unbilled", () => {
  it("is nothing until the final balance is invoiced", () => {
    expect(unbilled(400000, [inv("deposit", "paid", 40000)])).toBeNull();
  });

  it("shows the proposal growing or shrinking after the final balance", () => {
    const billed = [inv("deposit", "paid", 40000), inv("final", "paid", 360000)];
    expect(unbilled(400000, billed)).toBe(0);
    expect(unbilled(415000, billed)).toBe(15000);
    expect(unbilled(390000, billed)).toBe(-10000);
    expect(unbilled(415000, [...billed, inv("extra", "sent", 15000)])).toBe(0);
    expect(unbilled(415000, [inv("deposit", "paid", 40000), inv("final", "void", 360000)])).toBeNull();
  });
});

describe("the next invoice to suggest", () => {
  it("is a deposit the Florist types, then the final balance worked out, then an extra for anything unbilled", () => {
    expect(suggestInvoice(400000, [])).toEqual({ kind: "deposit", amountPence: null });
    expect(suggestInvoice(400000, [inv("deposit", "paid", 40000)])).toEqual({ kind: "final", amountPence: 360000 });
    expect(suggestInvoice(415000, [inv("deposit", "paid", 40000), inv("final", "sent", 360000)])).toEqual({ kind: "extra", amountPence: 15000 });
    expect(suggestInvoice(400000, [inv("deposit", "paid", 40000), inv("final", "sent", 360000)])).toEqual({ kind: "extra", amountPence: null });
  });

  it("suggests a typed final balance when there is no proposal yet", () => {
    expect(suggestInvoice(null, [inv("deposit", "paid", 40000)])).toEqual({ kind: "final", amountPence: null });
  });
});

describe("revenue", () => {
  it("counts paid, invoiced and outstanding, leaving drafts and voids out", () => {
    expect(revenue([inv("deposit", "paid", 40000), inv("final", "sent", 360000), inv("extra", "draft", 5000), inv("extra", "void", 1)])).toEqual({
      paidPence: 40000,
      invoicedPence: 400000,
      outstandingPence: 360000,
    });
  });
});

describe("expected income", () => {
  it("is the value not yet invoiced, labelled with the wedding", () => {
    expect(expectedIncome({ label: "Hart wedding", valuePence: 400000, lostOn: null }, [inv("deposit", "paid", 40000)])).toEqual({ label: "Hart wedding", pence: 360000 });
  });

  it("expects nothing from a lost wedding, one without a value, or one fully invoiced", () => {
    expect(expectedIncome({ label: "A", valuePence: 400000, lostOn: "2030-01-01" }, [])).toEqual({ label: "A", pence: 0 });
    expect(expectedIncome({ label: "A", valuePence: null, lostOn: null }, [])).toEqual({ label: "A", pence: 0 });
    expect(expectedIncome({ label: "A", valuePence: 1000, lostOn: null }, [inv("final", "paid", 2000)])).toEqual({ label: "A", pence: 0 });
  });
});

describe("a new invoice", () => {
  it("needs an amount more than zero", () => {
    expect(checkInvoiceAmount(100)).toBe(100);
    expect(() => checkInvoiceAmount(0)).toThrow("The amount must be more than zero.");
    expect(() => checkInvoiceAmount(null)).toThrow("The amount must be more than zero.");
  });
});
