import { refuse } from "./refusal";
import type { IsoDate } from "./dates";
import type { InvoiceStatus } from "./invoice";

/** A Wedding's Invoices: a Deposit, the Final balance, or an Extra after it. */
export const INVOICE_KINDS = ["deposit", "final", "extra"] as const;
export type InvoiceKind = (typeof INVOICE_KINDS)[number];

/** The fields the money rules read from an Invoice. */
export interface MoneyInvoice {
  kind: InvoiceKind;
  status: InvoiceStatus;
  amountPence: number;
}

const live = (invoices: readonly MoneyInvoice[]) => invoices.filter((i) => i.status !== "void");
const sum = (invoices: readonly MoneyInvoice[]) => invoices.reduce((s, i) => s + i.amountPence, 0);

/** The Final balance: the Value less everything already invoiced (voided Invoices aside), never below nothing. */
export function finalBalancePence(valuePence: number, invoices: readonly MoneyInvoice[]): number {
  return Math.max(0, valuePence - sum(live(invoices)));
}

/**
 * Once the Final balance is invoiced, how far the Value has moved from everything invoiced:
 * positive when the Proposal grew ("£X unbilled"), negative when it shrank ("£X over").
 * Null before the Final balance, when the gap is still expected.
 */
export function unbilled(valuePence: number | null, invoices: readonly MoneyInvoice[]): number | null {
  const ofIt = live(invoices);
  if (valuePence == null || !ofIt.some((i) => i.kind === "final")) return null;
  return valuePence - sum(ofIt);
}

export interface InvoiceSuggestion {
  kind: InvoiceKind;
  /** The amount to fill in, or null for the Florist to type, as she always does for a Deposit. */
  amountPence: number | null;
}

/** The Invoice to suggest next: a Deposit, then the Final balance, then an Extra for anything unbilled. */
export function suggestInvoice(valuePence: number | null, invoices: readonly MoneyInvoice[]): InvoiceSuggestion {
  const ofIt = live(invoices);
  if (!ofIt.some((i) => i.kind === "deposit")) return { kind: "deposit", amountPence: null };
  if (!ofIt.some((i) => i.kind === "final")) return { kind: "final", amountPence: valuePence == null ? null : finalBalancePence(valuePence, ofIt) };
  const gap = unbilled(valuePence, ofIt);
  return { kind: "extra", amountPence: gap != null && gap > 0 ? gap : null };
}

export interface Revenue {
  paidPence: number;
  invoicedPence: number;
  outstandingPence: number;
}

/** Revenue from a list of Invoices: paid, sent (invoiced) and what is still owed. Drafts and voids count for nothing. */
export function revenue(invoices: readonly MoneyInvoice[]): Revenue {
  const out = invoices.filter((i) => i.status === "sent" || i.status === "paid");
  const paidPence = sum(out.filter((i) => i.status === "paid"));
  const invoicedPence = sum(out);
  return { paidPence, invoicedPence, outstandingPence: invoicedPence - paidPence };
}

/** One labelled line of money a piece of work should still bring in. */
export interface ExpectedIncome {
  label: string;
  pence: number;
}

/** A Wedding's Expected income: its Value not yet invoiced. A Lost Wedding, or one without a Value, expects nothing. */
export function expectedIncome(w: { label: string; valuePence: number | null; lostOn: IsoDate | null }, invoices: readonly MoneyInvoice[]): ExpectedIncome {
  if (w.lostOn || w.valuePence == null) return { label: w.label, pence: 0 };
  return { label: w.label, pence: Math.max(0, w.valuePence - sum(live(invoices))) };
}

/** Refuses an Invoice with nothing to pay. */
export function checkInvoiceAmount(amountPence: number | null): number {
  if (amountPence == null || !(amountPence > 0)) refuse("The amount must be more than zero.");
  return amountPence;
}
