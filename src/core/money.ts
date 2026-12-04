import { refuse } from "./refusal";
import { addDays, addMonths, type IsoDate } from "./dates";
import type { InvoiceStatus } from "./invoice";

/**
 * A Couple's Invoices. Through Stripe: a Deposit, the Final balance, or an Extra after it.
 * Or a Wedding invoice: her own, carrying the total with its Deposit and balance in one.
 */
export const INVOICE_KINDS = ["deposit", "final", "extra", "wedding"] as const;
export type InvoiceKind = (typeof INVOICE_KINDS)[number];

/** The kinds sent through Stripe. */
export const STRIPE_INVOICE_KINDS = ["deposit", "final", "extra"] as const satisfies readonly InvoiceKind[];

/** How an Invoice is made and sent: through Stripe, or as her own Wedding invoice. */
export const INVOICE_TYPES = ["wedding", "stripe"] as const;
export type InvoiceType = (typeof INVOICE_TYPES)[number];

export const invoiceType = (kind: InvoiceKind): InvoiceType => (kind === "wedding" ? "wedding" : "stripe");

/**
 * The fields the money rules read from an Invoice. A Wedding invoice's amount is its total,
 * with its Deposit inside it and the day the Deposit was paid.
 */
export interface MoneyInvoice {
  kind: InvoiceKind;
  status: InvoiceStatus;
  amountPence: number;
  depositPence?: number | null;
  depositPaidAt?: string | null;
}

const live = (invoices: readonly MoneyInvoice[]) => invoices.filter((i) => i.status !== "void");
const sum = (invoices: readonly MoneyInvoice[]) => invoices.reduce((s, i) => s + i.amountPence, 0);
const booksTheDate = (i: MoneyInvoice) => i.kind === "deposit" || i.kind === "wedding";
const billsTheBalance = (i: MoneyInvoice) => i.kind === "final" || i.kind === "wedding";

/** What has been paid on an Invoice: all of it once paid, or a Wedding invoice's Deposit once that is. */
export function paidPenceOf(i: MoneyInvoice): number {
  if (i.status === "paid") return i.amountPence;
  if (i.status === "sent" && i.kind === "wedding" && i.depositPaidAt) return i.depositPence ?? 0;
  return 0;
}

/** Each payment made on an Invoice, with its day: one, or a Wedding invoice's Deposit and then its balance. */
export function invoicePayments(i: MoneyInvoice & { paidAt?: string | null }): { on: IsoDate; pence: number }[] {
  const day = (at: string) => at.slice(0, 10);
  if (i.kind !== "wedding") return i.status === "paid" && i.paidAt ? [{ on: day(i.paidAt), pence: i.amountPence }] : [];
  if (i.status !== "sent" && i.status !== "paid") return [];
  const deposit = i.depositPence ?? 0;
  const out = i.depositPaidAt ? [{ on: day(i.depositPaidAt), pence: deposit }] : [];
  if (i.status === "paid" && i.paidAt) out.push({ on: day(i.paidAt), pence: i.amountPence - (i.depositPaidAt ? deposit : 0) });
  return out;
}

/** What was paid on a list of Invoices from one day to another, both included, counting each payment on its own day. */
export function paidBetween(invoices: readonly (MoneyInvoice & { paidAt?: string | null })[], from: IsoDate, to: IsoDate): number {
  return invoices.flatMap(invoicePayments).reduce((s, p) => (p.on >= from && p.on <= to ? s + p.pence : s), 0);
}

/** Whether a Couple's balance is invoiced: a Final balance or a Wedding invoice that isn't void. */
export const hasFinalBalance = (invoices: readonly MoneyInvoice[]) => live(invoices).some(billsTheBalance);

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
  if (valuePence == null || !ofIt.some(billsTheBalance)) return null;
  return valuePence - sum(ofIt);
}

export interface InvoiceSuggestion {
  kind: InvoiceKind;
  /** The amount to fill in, or null for the Florist to type, as she always does for a Deposit. */
  amountPence: number | null;
}

/**
 * The Stripe Invoice to suggest next: a Deposit, then the Final balance, then an Extra for anything
 * unbilled. A Wedding invoice counts as both the Deposit and the Final balance.
 */
export function suggestInvoice(valuePence: number | null, invoices: readonly MoneyInvoice[]): InvoiceSuggestion {
  const ofIt = live(invoices);
  if (!ofIt.some(booksTheDate)) return { kind: "deposit", amountPence: null };
  if (!ofIt.some(billsTheBalance)) return { kind: "final", amountPence: valuePence == null ? null : finalBalancePence(valuePence, ofIt) };
  const gap = unbilled(valuePence, ofIt);
  return { kind: "extra", amountPence: gap != null && gap > 0 ? gap : null };
}

/**
 * The type of Invoice to offer first: a Wedding invoice while nothing has booked the date or billed
 * the balance yet, and Stripe after that, for Extras.
 */
export function suggestInvoiceType(invoices: readonly MoneyInvoice[]): InvoiceType {
  return live(invoices).some((i) => booksTheDate(i) || billsTheBalance(i)) ? "stripe" : "wedding";
}

/** Days after today that a Wedding invoice's Deposit is due, as for any Invoice. */
export const DEPOSIT_DUE_DAYS = 14;

export interface WeddingInvoiceSuggestion {
  /** The Value less everything already invoiced, or null for her to type before there is a Proposal. */
  totalPence: number | null;
  /** The Proposal's deposit share of that total. */
  depositPence: number | null;
  depositDueOn: IsoDate;
  /** The balance is contracted to be paid a month before the day. */
  dueOn: IsoDate | null;
}

/** A new Wedding invoice, filled in from the Proposal: its total, its Deposit, and when each is due. */
export function suggestWeddingInvoice(
  w: { valuePence: number | null; depositPercent: number | null; date: IsoDate | null },
  invoices: readonly MoneyInvoice[],
  today: IsoDate,
): WeddingInvoiceSuggestion {
  const totalPence = w.valuePence == null ? null : finalBalancePence(w.valuePence, invoices);
  const depositPence = totalPence == null || w.depositPercent == null ? null : Math.round((totalPence * w.depositPercent) / 100);
  return { totalPence, depositPence, depositDueOn: addDays(today, DEPOSIT_DUE_DAYS), dueOn: w.date ? addMonths(w.date, -1) : null };
}

/** A Wedding invoice laid out: its total, the Deposit and the balance, which of them are paid, and what is due now. */
export interface WeddingInvoiceFigures {
  totalPence: number;
  depositPence: number;
  balancePence: number;
  depositPaid: boolean;
  balancePaid: boolean;
  dueNowPence: number;
}

export function weddingInvoiceFigures(i: MoneyInvoice): WeddingInvoiceFigures {
  const depositPence = i.depositPence ?? 0;
  const balancePaid = i.status === "paid";
  const depositPaid = balancePaid || !!i.depositPaidAt;
  const balancePence = i.amountPence - depositPence;
  return {
    totalPence: i.amountPence,
    depositPence,
    balancePence,
    depositPaid,
    balancePaid,
    dueNowPence: balancePaid || i.status === "void" ? 0 : depositPaid ? balancePence : depositPence,
  };
}

export interface Revenue {
  paidPence: number;
  invoicedPence: number;
  outstandingPence: number;
}

/**
 * Revenue from a list of Invoices: paid, sent (invoiced) and what is still owed. Drafts and voids
 * count for nothing. A Wedding invoice with its Deposit paid counts the Deposit as paid.
 */
export function revenue(invoices: readonly MoneyInvoice[]): Revenue {
  const out = invoices.filter((i) => i.status === "sent" || i.status === "paid");
  const paidPence = out.reduce((s, i) => s + paidPenceOf(i), 0);
  const invoicedPence = sum(out);
  return { paidPence, invoicedPence, outstandingPence: invoicedPence - paidPence };
}

/** One labelled line of money a piece of work should still bring in. */
export interface ExpectedIncome {
  label: string;
  pence: number;
}

/** A Couple's Expected income: its Value not yet invoiced. A Lost Couple, or one without a Value, expects nothing. */
export function expectedIncome(w: { label: string; valuePence: number | null; lost: boolean }, invoices: readonly MoneyInvoice[]): ExpectedIncome {
  if (w.lost || w.valuePence == null) return { label: w.label, pence: 0 };
  return { label: w.label, pence: Math.max(0, w.valuePence - sum(live(invoices))) };
}

/** Refuses an Invoice with nothing to pay. */
export function checkInvoiceAmount(amountPence: number | null): number {
  if (amountPence == null || !(amountPence > 0)) refuse("The amount must be more than zero.");
  return amountPence;
}

/** Refuses a Wedding invoice whose Deposit is nothing, or more than its total. Returns both, checked. */
export function checkWeddingInvoice(totalPence: number | null, depositPence: number | null): { amountPence: number; depositPence: number } {
  const amountPence = checkInvoiceAmount(totalPence);
  if (depositPence == null || !(depositPence > 0)) refuse("The deposit must be more than zero.");
  if (depositPence > amountPence) refuse("The deposit can't be more than the total.");
  return { amountPence, depositPence };
}

/** A Wedding invoice PDF's file name: "Priya Nair & Tom Ellis invoice INV-1005.pdf". */
export function invoicePdfName(label: string, number: string): string {
  return `${`${label.trim()} invoice ${number}`.trim().replace(/[\\/:*?"<>|]+/g, "").slice(0, 120)}.pdf`;
}
