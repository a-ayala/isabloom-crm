import { refuse } from "./refusal";
import type { IsoDate } from "./dates";
export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

/**
 * What an Invoice looks like to the Florist today. Unpaid and Overdue are both a sent
 * Invoice; which one depends on the due date, so they are worked out, never stored.
 */
export type InvoiceState = "draft" | "unpaid" | "overdue" | "paid" | "void";

/** The lists the Invoices page can show. Unpaid includes Overdue. */
export const INVOICE_VIEWS = ["all", "unpaid", "overdue", "draft", "paid", "void"] as const;
export type InvoiceView = (typeof INVOICE_VIEWS)[number];

export function invoiceState(i: { status: InvoiceStatus; dueOn?: IsoDate | null }, today: IsoDate): InvoiceState {
  if (i.status !== "sent") return i.status;
  return i.dueOn && i.dueOn < today ? "overdue" : "unpaid";
}

export function inInvoiceView(i: { status: InvoiceStatus; dueOn?: IsoDate | null }, view: InvoiceView, today: IsoDate): boolean {
  if (view === "all") return true;
  const state = invoiceState(i, today);
  return view === "unpaid" ? state === "unpaid" || state === "overdue" : state === view;
}

/** The total of a list of Invoices, leaving voided ones out. */
export const liveTotalPence = (invoices: readonly { status: InvoiceStatus; amountPence: number }[]) =>
  invoices.reduce((sum, i) => (i.status === "void" ? sum : sum + i.amountPence), 0);

/** A status an Invoice can move to. Nothing goes back to draft. */
export type InvoiceStatusTarget = Exclude<InvoiceStatus, "draft">;

const NEXT: Record<InvoiceStatus, readonly InvoiceStatusTarget[]> = {
  draft: ["sent", "void"],
  sent: ["paid", "void"],
  paid: [],
  void: [],
};

/** The statuses an Invoice can move to next, in the order to offer them. */
export const invoiceActions = (status: InvoiceStatus): readonly InvoiceStatusTarget[] => NEXT[status];

export type InvoiceStatusChange =
  | { status: "sent"; issuedOn: IsoDate }
  | { status: "paid"; paidAt: IsoDate }
  | { status: "void" };

/** The fields to save when an Invoice changes status on a day. Throws for a change its status doesn't allow. */
export function changeInvoiceStatus(
  i: { status: InvoiceStatus; issuedOn?: IsoDate | null },
  to: InvoiceStatusTarget,
  on: IsoDate,
): InvoiceStatusChange {
  if (!NEXT[i.status].includes(to)) refuse(`A ${i.status} invoice can't be marked ${to}.`);
  if (to === "sent") return { status: "sent", issuedOn: i.issuedOn ?? on };
  if (to === "paid") return { status: "paid", paidAt: on };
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
