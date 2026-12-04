import { describe, expect, it } from "vitest";
import { checkInvoiceAmount, checkWeddingInvoice, expectedIncome, finalBalancePence, hasFinalBalance, invoicePayments, invoicePdfName, paidBetween, revenue, suggestInvoice, suggestInvoiceType, suggestWeddingInvoice, unbilled, weddingInvoiceFigures, type MoneyInvoice } from "./index";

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
  it("is the value not yet invoiced, labelled with the couple", () => {
    expect(expectedIncome({ label: "Sophie & James Hart", valuePence: 400000, lost: false }, [inv("deposit", "paid", 40000)])).toEqual({ label: "Sophie & James Hart", pence: 360000 });
  });

  it("expects nothing from a lost couple, one without a value, or one fully invoiced", () => {
    expect(expectedIncome({ label: "A", valuePence: 400000, lost: true }, [])).toEqual({ label: "A", pence: 0 });
    expect(expectedIncome({ label: "A", valuePence: null, lost: false }, [])).toEqual({ label: "A", pence: 0 });
    expect(expectedIncome({ label: "A", valuePence: 1000, lost: false }, [inv("final", "paid", 2000)])).toEqual({ label: "A", pence: 0 });
  });
});

describe("a new invoice", () => {
  it("needs an amount more than zero", () => {
    expect(checkInvoiceAmount(100)).toBe(100);
    expect(() => checkInvoiceAmount(0)).toThrow("The amount must be more than zero.");
    expect(() => checkInvoiceAmount(null)).toThrow("The amount must be more than zero.");
  });
});

describe("wedding invoices in the money", () => {
  const wedding = (status: MoneyInvoice["status"], depositPaidAt: string | null, paidAt: string | null = null) => ({
    kind: "wedding" as const,
    status,
    amountPence: 400000,
    depositPence: 100000,
    depositPaidAt,
    paidAt,
  });

  it("counts the deposit as paid once it is in, and the whole total once paid in full", () => {
    expect(revenue([wedding("sent", null)])).toEqual({ paidPence: 0, invoicedPence: 400000, outstandingPence: 400000 });
    expect(revenue([wedding("sent", "2029-06-01")])).toEqual({ paidPence: 100000, invoicedPence: 400000, outstandingPence: 300000 });
    expect(revenue([wedding("paid", "2029-06-01", "2030-05-01")])).toEqual({ paidPence: 400000, invoicedPence: 400000, outstandingPence: 0 });
  });

  it("puts each payment on its own day, so the deposit and the balance can fall in different months", () => {
    expect(invoicePayments(wedding("paid", "2029-06-01T10:00:00Z", "2030-05-01"))).toEqual([
      { on: "2029-06-01", pence: 100000 },
      { on: "2030-05-01", pence: 300000 },
    ]);
    expect(paidBetween([wedding("paid", "2029-06-01", "2030-05-01"), inv("extra", "paid", 3000)], "2030-01-01", "2030-12-31")).toBe(300000);
    expect(paidBetween([{ ...inv("extra", "paid", 3000), paidAt: "2030-05-20" }], "2030-05-01", "2030-05-31")).toBe(3000);
  });

  it("counts as both the deposit and the final balance, so an extra is suggested next", () => {
    expect(hasFinalBalance([wedding("draft", null)])).toBe(true);
    expect(hasFinalBalance([wedding("void", null)])).toBe(false);
    expect(suggestInvoice(415000, [wedding("sent", null)])).toEqual({ kind: "extra", amountPence: 15000 });
    expect(unbilled(415000, [wedding("sent", null)])).toBe(15000);
  });

  it("is offered first, and Stripe once something has booked the date or billed the balance", () => {
    expect(suggestInvoiceType([])).toBe("wedding");
    expect(suggestInvoiceType([wedding("void", null)])).toBe("wedding");
    expect(suggestInvoiceType([wedding("sent", null)])).toBe("stripe");
    expect(suggestInvoiceType([inv("deposit", "paid", 40000)])).toBe("stripe");
  });

  it("is filled in from the proposal: the value less anything invoiced, its deposit share, the deposit due in 14 days and the balance a month before the day", () => {
    expect(suggestWeddingInvoice({ valuePence: 400000, depositPercent: 25, date: "2030-06-15" }, [], "2029-06-01")).toEqual({
      totalPence: 400000,
      depositPence: 100000,
      depositDueOn: "2029-06-15",
      dueOn: "2030-05-15",
    });
    expect(suggestWeddingInvoice({ valuePence: 400000, depositPercent: 25, date: null }, [inv("extra", "sent", 20000)], "2029-06-01")).toMatchObject({ totalPence: 380000, depositPence: 95000, dueOn: null });
    expect(suggestWeddingInvoice({ valuePence: null, depositPercent: null, date: null }, [], "2029-06-01")).toMatchObject({ totalPence: null, depositPence: null });
  });

  it("lays out the total, deposit and balance, and what is due now", () => {
    expect(weddingInvoiceFigures(wedding("sent", null))).toEqual({ totalPence: 400000, depositPence: 100000, balancePence: 300000, depositPaid: false, balancePaid: false, dueNowPence: 100000 });
    expect(weddingInvoiceFigures(wedding("sent", "2029-06-01"))).toMatchObject({ depositPaid: true, balancePaid: false, dueNowPence: 300000 });
    expect(weddingInvoiceFigures(wedding("paid", "2029-06-01", "2030-05-01"))).toMatchObject({ depositPaid: true, balancePaid: true, dueNowPence: 0 });
  });

  it("needs a deposit more than zero and no more than the total", () => {
    expect(checkWeddingInvoice(400000, 100000)).toEqual({ amountPence: 400000, depositPence: 100000 });
    expect(() => checkWeddingInvoice(400000, null)).toThrow("The deposit must be more than zero.");
    expect(() => checkWeddingInvoice(400000, 400001)).toThrow("The deposit can't be more than the total.");
    expect(() => checkWeddingInvoice(null, 100)).toThrow("The amount must be more than zero.");
  });
});

describe("a wedding invoice's PDF", () => {
  it("is named by the couple and the invoice number, without characters a file name can't hold", () => {
    expect(invoicePdfName("Priya Nair & Tom Ellis", "INV-1005")).toBe("Priya Nair & Tom Ellis invoice INV-1005.pdf");
    expect(invoicePdfName("Ana / Bo", "INV-1001")).toBe("Ana  Bo invoice INV-1001.pdf");
  });
});
