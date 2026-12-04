import { refuse } from "./refusal";
import type { IsoDate } from "./dates";
import type { InvoiceKind } from "./money";
export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

/**
 * What an Invoice looks like to the Florist today. Unpaid, Deposit paid and Overdue are all a
 * sent Invoice; which one depends on the due dates and the Deposit, so they are worked out, never stored.
 */
export type InvoiceState = "draft" | "unpaid" | "deposit_paid" | "overdue" | "paid" | "void";

/**
 * The fields an Invoice's state reads. A Wedding invoice also has its Deposit's due date and the
 * day it was paid; `dueOn` is then when the balance is due.
 */
export interface StatefulInvoice {
  kind?: InvoiceKind;
  status: InvoiceStatus;
  dueOn?: IsoDate | null;
  depositDueOn?: IsoDate | null;
  depositPaidAt?: string | null;
}

const isWeddingInvoice = (i: { kind?: InvoiceKind }) => i.kind === "wedding";

/** The lists the Invoices page can show. Unpaid includes Overdue. */
export const INVOICE_VIEWS = ["all", "unpaid", "overdue", "draft", "paid", "void"] as const;
export type InvoiceView = (typeof INVOICE_VIEWS)[number];

/** When the next payment on an Invoice is due: a Wedding invoice's Deposit until it is paid, then its balance. */
export function invoiceDueOn(i: StatefulInvoice): IsoDate | null {
  if (isWeddingInvoice(i) && !i.depositPaidAt) return i.depositDueOn ?? i.dueOn ?? null;
  return i.dueOn ?? null;
}

export function invoiceState(i: StatefulInvoice, today: IsoDate): InvoiceState {
  if (i.status !== "sent") return i.status;
  const passed = (d: IsoDate | null | undefined) => !!d && d < today;
  if (passed(invoiceDueOn(i)) || passed(i.dueOn)) return "overdue";
  return isWeddingInvoice(i) && i.depositPaidAt ? "deposit_paid" : "unpaid";
}

/** Unpaid includes Overdue and a Wedding invoice with only its Deposit paid: money is still owed on all three. */
export function inInvoiceView(i: StatefulInvoice, view: InvoiceView, today: IsoDate): boolean {
  if (view === "all") return true;
  const state = invoiceState(i, today);
  return view === "unpaid" ? state === "unpaid" || state === "deposit_paid" || state === "overdue" : state === view;
}

/** The total of a list of Invoices, leaving voided ones out. */
export const liveTotalPence = (invoices: readonly { status: InvoiceStatus; amountPence: number }[]) =>
  invoices.reduce((sum, i) => (i.status === "void" ? sum : sum + i.amountPence), 0);

/** What an Invoice can be marked next. Nothing goes back to draft. A Wedding invoice's Deposit is marked paid on its own. */
export type InvoiceStatusTarget = Exclude<InvoiceStatus, "draft"> | "deposit_paid";

const NEXT: Record<InvoiceStatus, readonly InvoiceStatusTarget[]> = {
  draft: ["sent", "void"],
  sent: ["paid", "void"],
  paid: [],
  void: [],
};

type ActionableInvoice = { kind?: InvoiceKind; status: InvoiceStatus; depositPaidAt?: string | null };

/**
 * What an Invoice can be marked next, in the order to offer them. A sent Wedding invoice offers
 * its Deposit paid, or the whole of it paid; once the Deposit is paid it can only be paid in full.
 */
export function invoiceActions(i: ActionableInvoice): readonly InvoiceStatusTarget[] {
  if (isWeddingInvoice(i) && i.status === "sent") return i.depositPaidAt ? ["paid"] : ["deposit_paid", "paid", "void"];
  return NEXT[i.status];
}

export type InvoiceStatusChange =
  | { status: "sent"; issuedOn: IsoDate }
  | { depositPaidAt: IsoDate }
  | { status: "paid"; paidAt: IsoDate; depositPaidAt?: string }
  | { status: "void" };

/**
 * The fields to save when an Invoice is marked on a day. Throws for a change it doesn't allow.
 * A Wedding invoice paid in full has its Deposit paid too, on that day if it wasn't marked before.
 */
export function changeInvoiceStatus(
  i: ActionableInvoice & { issuedOn?: IsoDate | null },
  to: InvoiceStatusTarget,
  on: IsoDate,
): InvoiceStatusChange {
  if (!invoiceActions(i).includes(to)) {
    if (to === "deposit_paid") refuse(i.depositPaidAt ? "The deposit is already marked paid." : "Only a sent wedding invoice has a deposit to mark paid.");
    if (to === "void" && i.depositPaidAt) refuse("A wedding invoice with its deposit paid can't be voided.");
    refuse(`A ${i.status} invoice can't be marked ${to}.`);
  }
  if (to === "sent") return { status: "sent", issuedOn: i.issuedOn ?? on };
  if (to === "deposit_paid") return { depositPaidAt: on };
  if (to === "paid") return isWeddingInvoice(i) ? { status: "paid", paidAt: on, depositPaidAt: i.depositPaidAt ?? on } : { status: "paid", paidAt: on };
  return { status: "void" };
}

const numberOf = (i: { number: string }) => Number(i.number.replace(/\D/g, "")) || 0;

/** The number for the next Invoice: one after the highest so far, starting at INV-1001. */
export function nextInvoiceNumber(numbers: readonly string[]): string {
  return `INV-${Math.max(1000, ...numbers.map((n) => numberOf({ number: n }))) + 1}`;
}

/** Invoices in number order, compared as numbers so INV-10000 follows INV-9999. Returns a new list. */
export function byInvoiceNumber<I extends { number: string }>(invoices: readonly I[], order: "oldest first" | "newest first"): I[] {
  const sign = order === "oldest first" ? 1 : -1;
  return [...invoices].sort((a, b) => sign * (numberOf(a) - numberOf(b)));
}
