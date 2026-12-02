import { addDays, type IsoDate } from "./dates";
import type { InvoiceKind, InvoiceStatus } from "./billing";
import { invoiceState } from "./invoice";
import { isBooked, isLost, pipelineFor, type JobType, type LostReason } from "./pipeline";

const TYPES: readonly JobType[] = ["wedding", "contract", "event", "order"];

export interface SummaryJob {
  id: string;
  type: JobType;
  stage: string | null;
  lostReason?: LostReason | null;
  valuePence?: number | null;
}

export interface SummaryInvoice {
  jobId: string;
  kind: InvoiceKind;
  status: InvoiceStatus;
  amountPence: number;
  dueOn?: IsoDate | null;
  paidAt?: string | null;
}

export interface BusinessSummary<I> {
  paidLast30DaysPence: number;
  /** Sent Invoices not yet paid, overdue ones included, with their total. */
  unpaid: { invoices: I[]; totalPence: number };
  /** Weddings booked and still to come, with their combined value. */
  bookedWeddings: { count: number; valuePence: number };
  /** Paid per month for the last `months` months, oldest first, split by Job type. */
  paidByMonth: { month: string; byType: Record<JobType, number>; totalPence: number }[];
  /** Open Weddings at each Stage, with their combined value. Lost Weddings are left out. */
  weddingPipeline: { stage: string; count: number; valuePence: number }[];
}

const monthsBack = (today: IsoDate, n: number) =>
  Array.from({ length: n }, (_, i) => {
    const d = new Date(`${today.slice(0, 7)}-15T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - (n - 1 - i));
    return d.toISOString().slice(0, 7);
  });

/**
 * The money and work figures the dashboard shows. A rough guide, not accounts:
 * Stripe holds the exact record.
 */
export function businessSummary<I extends SummaryInvoice>(
  book: { jobs: readonly SummaryJob[]; invoices: readonly I[] },
  today: IsoDate,
  months = 6,
): BusinessSummary<I> {
  const typeOf = new Map(book.jobs.map((j) => [j.id, j.type]));
  const paid = book.invoices.filter((i) => i.status === "paid" && i.paidAt);
  const sum = (xs: readonly { amountPence: number }[]) => xs.reduce((s, i) => s + i.amountPence, 0);

  const unpaid = book.invoices.filter((i) => {
    const state = invoiceState(i, today);
    return state === "unpaid" || state === "overdue";
  });
  const booked = book.jobs.filter((j) => j.type === "wedding" && isBooked(j) && j.stage !== "Done");

  return {
    paidLast30DaysPence: sum(paid.filter((i) => i.paidAt!.slice(0, 10) >= addDays(today, -30))),
    unpaid: { invoices: unpaid, totalPence: sum(unpaid) },
    bookedWeddings: { count: booked.length, valuePence: booked.reduce((s, j) => s + (j.valuePence ?? 0), 0) },
    paidByMonth: monthsBack(today, months).map((month) => {
      const inMonth = paid.filter((i) => i.paidAt!.startsWith(month));
      const byType = Object.fromEntries(TYPES.map((t) => [t, sum(inMonth.filter((i) => typeOf.get(i.jobId) === t))])) as Record<JobType, number>;
      return { month, byType, totalPence: sum(inMonth) };
    }),
    weddingPipeline: (pipelineFor("wedding") ?? []).map((stage) => {
      const js = book.jobs.filter((j) => j.type === "wedding" && j.stage === stage && !isLost(j));
      return { stage, count: js.length, valuePence: js.reduce((s, j) => s + (j.valuePence ?? 0), 0) };
    }),
  };
}
