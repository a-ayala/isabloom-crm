import { addDays, type IsoDate } from "./dates";
import type { InvoiceKind, InvoiceStatus } from "./billing";
import { invoiceState } from "./invoice";
import type { JobType } from "./kinds";
import { isBooked, type LostReason } from "./pipeline";

export interface SummaryJob {
  id: string;
  type: JobType;
  stage: string | null;
  lostReason?: LostReason | null;
  valuePence?: number | null;
  date?: IsoDate | null;
}

export interface SummaryInvoice {
  jobId: string | null;
  kind: InvoiceKind;
  status: InvoiceStatus;
  amountPence: number;
  dueOn?: IsoDate | null;
  paidAt?: string | null;
}

export interface BusinessSummary<I> {
  /** Paid today or in the 29 days before. */
  paidLast30DaysPence: number;
  /** Sent Invoices not yet paid, overdue ones included, with their total. */
  unpaid: { invoices: I[]; totalPence: number };
  /** Weddings booked and still to come, with their combined value. */
  bookedWeddings: { count: number; valuePence: number };
}

/**
 * The money and work figures the dashboard shows. A rough guide, not accounts:
 * Stripe holds the exact record.
 */
export function businessSummary<I extends SummaryInvoice>(
  book: { jobs: readonly SummaryJob[]; invoices: readonly I[] },
  today: IsoDate,
): BusinessSummary<I> {
  const paid = book.invoices.filter((i) => i.status === "paid" && i.paidAt);
  const sum = (xs: readonly { amountPence: number }[]) => xs.reduce((s, i) => s + i.amountPence, 0);

  const unpaid = book.invoices.filter((i) => {
    const state = invoiceState(i, today);
    return state === "unpaid" || state === "overdue";
  });
  const booked = book.jobs.filter((j) => j.type === "wedding" && isBooked(j) && j.stage !== "Done" && (!j.date || j.date >= today));

  return {
    paidLast30DaysPence: sum(paid.filter((i) => i.paidAt!.slice(0, 10) >= addDays(today, -29))),
    unpaid: { invoices: unpaid, totalPence: sum(unpaid) },
    bookedWeddings: { count: booked.length, valuePence: booked.reduce((s, j) => s + (j.valuePence ?? 0), 0) },
  };
}
