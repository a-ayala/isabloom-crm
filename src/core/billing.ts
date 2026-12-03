import { addDays, type IsoDate } from "./dates";
import type { JobType } from "./pipeline";
import { visitDates, type Schedule } from "./schedule";

export type InvoiceKind = "deposit" | "final" | "monthly" | "visit" | "one_off";
export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

export interface InvoiceSummary {
  kind: InvoiceKind;
  status: InvoiceStatus;
  amountPence?: number;
  period?: string | null;
  visitDate?: IsoDate | null;
}

export interface ContractTerms {
  schedule: Schedule;
  skipped: readonly IsoDate[];
  perVisitPence: number;
  billing: "monthly" | "per_visit";
}

export type ReadyItem =
  | { kind: "monthly"; period: string; visits: IsoDate[]; amountPence: number }
  | { kind: "visit"; visitDate: IsoDate; amountPence: number };

/**
 * What a Contract can be invoiced for today: finished months (monthly billing) or
 * past Visits (per-visit billing) that no live Invoice covers yet.
 */
export function readyToInvoice(
  contract: ContractTerms,
  invoices: readonly InvoiceSummary[],
  today: IsoDate,
): ReadyItem[] {
  const live = invoices.filter((i) => i.status !== "void");
  const past = visitDates(contract.schedule, { from: contract.schedule.startDate, to: addDays(today, -1) }, contract.skipped);

  if (contract.billing === "per_visit") {
    return past
      .filter((d) => !live.some((i) => i.visitDate === d))
      .map((visitDate) => ({ kind: "visit", visitDate, amountPence: contract.perVisitPence }));
  }

  const thisMonth = today.slice(0, 7);
  const byMonth = new Map<string, IsoDate[]>();
  for (const d of past) {
    const month = d.slice(0, 7);
    if (month >= thisMonth) continue;
    byMonth.set(month, [...(byMonth.get(month) ?? []), d]);
  }
  return [...byMonth]
    .filter(([period]) => !live.some((i) => i.period === period))
    .map(([period, visits]) => ({ kind: "monthly", period, visits, amountPence: visits.length * contract.perVisitPence }));
}

/** A Wedding's Final balance: its value less every live Deposit invoiced, and never below nothing. */
export function finalBalancePence(weddingValuePence: number, invoices: readonly InvoiceSummary[]): number {
  const deposits = invoices
    .filter((i) => i.kind === "deposit" && i.status !== "void")
    .reduce((sum, i) => sum + (i.amountPence ?? 0), 0);
  return Math.max(0, weddingValuePence - deposits);
}

/** Whether a Contract at this Stage has Visits to invoice: once it is Active, and after it Ends. */
export const billsVisits = (stage: string | null) => stage === "Active" || stage === "Ended";

const INVOICE_KINDS: Record<JobType, readonly InvoiceKind[]> = {
  wedding: ["deposit", "final"],
  contract: ["monthly", "visit"],
  event: ["one_off"],
  order: ["one_off"],
};

/** The kinds of Invoice a Job type takes, in the order to offer them. */
export const invoiceKindsFor = (type: JobType): readonly InvoiceKind[] => INVOICE_KINDS[type];

export interface InvoiceSuggestion {
  /** The kinds of Invoice this Job takes, in the order to offer them. */
  kinds: readonly InvoiceKind[];
  /** The kind to pick by default. */
  kind: InvoiceKind;
  /** The amount to fill in, or null for the Florist to type (such as a Deposit, or anything after the Final balance). */
  amountPence: number | null;
  /** A Wedding's Final balance, or null for other Jobs or a Wedding with no value yet. */
  finalBalancePence: number | null;
  /** Whether a live Final balance Invoice already exists. */
  hasFinal: boolean;
}

/**
 * The Invoice to suggest next for a Job: a Deposit then the Final balance for a Wedding,
 * the Contract's billing kind, or a One-off Invoice for the Job's value.
 */
export function suggestInvoice(
  job: { type: JobType; valuePence?: number | null; billing?: "monthly" | "per_visit" | null },
  invoices: readonly InvoiceSummary[],
): InvoiceSuggestion {
  const live = invoices.filter((i) => i.status !== "void");
  const kinds = invoiceKindsFor(job.type);
  if (job.type === "wedding") {
    const hasDeposit = live.some((i) => i.kind === "deposit");
    const hasFinal = live.some((i) => i.kind === "final");
    const finalBalance = job.valuePence != null ? finalBalancePence(job.valuePence, invoices) : null;
    return hasDeposit
      ? { kinds, kind: "final", amountPence: hasFinal ? null : finalBalance, finalBalancePence: finalBalance, hasFinal }
      : { kinds, kind: "deposit", amountPence: null, finalBalancePence: finalBalance, hasFinal };
  }
  if (job.type === "contract") {
    return { kinds, kind: job.billing === "per_visit" ? "visit" : "monthly", amountPence: null, finalBalancePence: null, hasFinal: false };
  }
  return { kinds, kind: "one_off", amountPence: job.valuePence || null, finalBalancePence: null, hasFinal: false };
}
