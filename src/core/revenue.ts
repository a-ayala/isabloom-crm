import type { InvoiceSummary } from "./billing";

export interface JobRevenue {
  paidPence: number;
  invoicedPence: number;
  outstandingPence: number;
}

/** Revenue for one Job from its Invoices. Drafts and voided Invoices count for nothing. */
export function jobRevenue(invoices: readonly InvoiceSummary[]): JobRevenue {
  let paidPence = 0;
  let invoicedPence = 0;
  for (const i of invoices) {
    if (i.status === "draft" || i.status === "void") continue;
    invoicedPence += i.amountPence ?? 0;
    if (i.status === "paid") paidPence += i.amountPence ?? 0;
  }
  return { paidPence, invoicedPence, outstandingPence: invoicedPence - paidPence };
}
