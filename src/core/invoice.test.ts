import { describe, expect, it } from "vitest";
import { byInvoiceNumber, changeInvoiceStatus, invoiceActions, invoiceDueOn, invoiceState, inInvoiceView, liveTotalPence, nextInvoiceNumber } from "./index";

const sent = { status: "sent" as const, dueOn: "2026-12-10", issuedOn: "2026-11-26", paidAt: null };

describe("invoice state", () => {
  it("is unpaid once sent, and overdue once the due date has passed", () => {
    expect(invoiceState(sent, "2026-12-10")).toBe("unpaid");
    expect(invoiceState(sent, "2026-12-11")).toBe("overdue");
    expect(invoiceState({ status: "draft", dueOn: "2026-01-01" }, "2026-12-11")).toBe("draft");
    expect(invoiceState({ status: "paid", dueOn: "2026-01-01" }, "2026-12-11")).toBe("paid");
  });

  it("puts overdue invoices in the unpaid view too", () => {
    expect(inInvoiceView(sent, "unpaid", "2026-12-11")).toBe(true);
    expect(inInvoiceView(sent, "overdue", "2026-12-11")).toBe(true);
    expect(inInvoiceView(sent, "overdue", "2026-12-01")).toBe(false);
    expect(inInvoiceView(sent, "all", "2026-12-01")).toBe(true);
    expect(inInvoiceView(sent, "paid", "2026-12-01")).toBe(false);
  });
});

describe("invoice totals", () => {
  it("leaves voided invoices out", () => {
    expect(liveTotalPence([{ status: "paid", amountPence: 100 }, { status: "void", amountPence: 50 }, { status: "draft", amountPence: 25 }])).toBe(125);
  });
});

describe("invoice status changes", () => {
  it("offers sending or voiding a draft, paying or voiding a sent invoice, and nothing after", () => {
    expect(invoiceActions({ status: "draft" })).toEqual(["sent", "void"]);
    expect(invoiceActions({ status: "sent" })).toEqual(["paid", "void"]);
    expect(invoiceActions({ status: "paid" })).toEqual([]);
    expect(invoiceActions({ status: "void" })).toEqual([]);
  });

  it("dates a send and a payment, keeping an earlier issue date", () => {
    expect(changeInvoiceStatus({ status: "draft", issuedOn: null }, "sent", "2026-12-02")).toEqual({ status: "sent", issuedOn: "2026-12-02" });
    expect(changeInvoiceStatus({ status: "draft", issuedOn: "2026-11-30" }, "sent", "2026-12-02")).toEqual({ status: "sent", issuedOn: "2026-11-30" });
    expect(changeInvoiceStatus(sent, "paid", "2026-12-02")).toEqual({ status: "paid", paidAt: "2026-12-02" });
  });

  it("refuses a change the status doesn't allow", () => {
    expect(() => changeInvoiceStatus({ status: "paid", issuedOn: null }, "void", "2026-12-02")).toThrow(/paid invoice can't be marked void/);
  });
});

describe("invoice order", () => {
  it("sorts by invoice number as a number, so INV-10000 comes after INV-9999", () => {
    const list = [{ number: "INV-10000" }, { number: "INV-1002" }, { number: "INV-9999" }];
    expect(byInvoiceNumber(list, "oldest first").map((i) => i.number)).toEqual(["INV-1002", "INV-9999", "INV-10000"]);
    expect(byInvoiceNumber(list, "newest first").map((i) => i.number)).toEqual(["INV-10000", "INV-9999", "INV-1002"]);
  });
});

describe("invoice numbers", () => {
  it("start at INV-1001 and follow the highest so far, as numbers", () => {
    expect(nextInvoiceNumber([])).toBe("INV-1001");
    expect(nextInvoiceNumber(["INV-1001", "INV-1003", "INV-1002"])).toBe("INV-1004");
    expect(nextInvoiceNumber(["INV-9999", "INV-10000"])).toBe("INV-10001");
  });
});

describe("a wedding invoice", () => {
  const wedding = { kind: "wedding" as const, status: "sent" as const, issuedOn: "2026-11-26", depositDueOn: "2026-12-10", dueOn: "2030-05-15", depositPaidAt: null };
  const depositPaid = { ...wedding, depositPaidAt: "2026-12-05" };

  it("is unpaid once sent, overdue once its deposit's due date passes, and deposit paid once that is in", () => {
    expect(invoiceState(wedding, "2026-12-10")).toBe("unpaid");
    expect(invoiceState(wedding, "2026-12-11")).toBe("overdue");
    expect(invoiceState(depositPaid, "2026-12-11")).toBe("deposit_paid");
    expect(invoiceState(depositPaid, "2030-05-16")).toBe("overdue");
    expect(invoiceState({ ...depositPaid, status: "paid" }, "2030-05-16")).toBe("paid");
  });

  it("is due on its deposit's date until the deposit is paid, then on the balance's", () => {
    expect(invoiceDueOn(wedding)).toBe("2026-12-10");
    expect(invoiceDueOn(depositPaid)).toBe("2030-05-15");
    expect(invoiceDueOn({ status: "sent", dueOn: "2026-12-10", depositDueOn: "2026-01-01" })).toBe("2026-12-10");
  });

  it("stays in the unpaid view with only its deposit paid", () => {
    expect(inInvoiceView(depositPaid, "unpaid", "2026-12-11")).toBe(true);
    expect(inInvoiceView(depositPaid, "paid", "2026-12-11")).toBe(false);
  });

  it("offers the deposit paid, paid in full or void once sent, and only paid in full after the deposit", () => {
    expect(invoiceActions({ ...wedding, status: "draft" })).toEqual(["sent", "void"]);
    expect(invoiceActions(wedding)).toEqual(["deposit_paid", "paid", "void"]);
    expect(invoiceActions(depositPaid)).toEqual(["paid"]);
    expect(invoiceActions({ ...depositPaid, status: "paid" })).toEqual([]);
  });

  it("dates the deposit and the balance separately, and a payment in full pays the deposit too", () => {
    expect(changeInvoiceStatus(wedding, "deposit_paid", "2026-12-05")).toEqual({ depositPaidAt: "2026-12-05" });
    expect(changeInvoiceStatus(depositPaid, "paid", "2030-05-01")).toEqual({ status: "paid", paidAt: "2030-05-01", depositPaidAt: "2026-12-05" });
    expect(changeInvoiceStatus(wedding, "paid", "2030-05-01")).toEqual({ status: "paid", paidAt: "2030-05-01", depositPaidAt: "2030-05-01" });
  });

  it("refuses a second deposit, a deposit on a draft or a Stripe invoice, and voiding once the deposit is paid", () => {
    expect(() => changeInvoiceStatus(depositPaid, "deposit_paid", "2026-12-06")).toThrow("The deposit is already marked paid.");
    expect(() => changeInvoiceStatus({ ...wedding, status: "draft" }, "deposit_paid", "2026-12-06")).toThrow("Only a sent wedding invoice has a deposit to mark paid.");
    expect(() => changeInvoiceStatus({ ...sent, kind: "deposit" }, "deposit_paid", "2026-12-06")).toThrow("Only a sent wedding invoice has a deposit to mark paid.");
    expect(() => changeInvoiceStatus(depositPaid, "void", "2026-12-06")).toThrow("A wedding invoice with its deposit paid can't be voided.");
  });
});
