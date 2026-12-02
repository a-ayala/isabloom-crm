import { describe, expect, it } from "vitest";
import { jobRevenue } from "./index";

describe("job revenue", () => {
  it("counts paid, invoiced and outstanding, ignoring drafts and voided invoices", () => {
    const invoices = [
      { kind: "deposit" as const, status: "paid" as const, amountPence: 120000 },
      { kind: "final" as const, status: "sent" as const, amountPence: 360000 },
      { kind: "one_off" as const, status: "draft" as const, amountPence: 5000 },
      { kind: "one_off" as const, status: "void" as const, amountPence: 7000 },
    ];
    expect(jobRevenue(invoices)).toEqual({
      paidPence: 120000,
      invoicedPence: 480000,
      outstandingPence: 360000,
    });
  });
});
