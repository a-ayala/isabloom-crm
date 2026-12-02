import { addDays, type IsoDate } from "./dates";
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

/** A Wedding's Final balance: its value less every live Deposit invoiced. */
export function finalBalancePence(weddingValuePence: number, invoices: readonly InvoiceSummary[]): number {
  const deposits = invoices
    .filter((i) => i.kind === "deposit" && i.status !== "void")
    .reduce((sum, i) => sum + (i.amountPence ?? 0), 0);
  return weddingValuePence - deposits;
}
