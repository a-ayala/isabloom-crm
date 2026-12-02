import type { IsoDate } from "./dates";
import type { InvoiceStatus } from "./billing";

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

const NEXT: Record<InvoiceStatus, readonly InvoiceStatus[]> = {
  draft: ["sent", "void"],
  sent: ["paid", "void"],
  paid: [],
  void: [],
};

/** The statuses an Invoice can move to next, in the order to offer them. */
export const invoiceActions = (status: InvoiceStatus): readonly InvoiceStatus[] => NEXT[status];

export type InvoiceStatusChange =
  | { status: "sent"; issuedOn: IsoDate }
  | { status: "paid"; paidAt: IsoDate }
  | { status: "void" | "draft" };

/** The fields to save when an Invoice changes status on a day. Throws for a change its status doesn't allow. */
export function changeInvoiceStatus(
  i: { status: InvoiceStatus; issuedOn?: IsoDate | null },
  to: InvoiceStatus,
  on: IsoDate,
): InvoiceStatusChange {
  if (!NEXT[i.status].includes(to)) throw new Error(`A ${i.status} invoice can't be marked ${to}.`);
  if (to === "sent") return { status: "sent", issuedOn: i.issuedOn ?? on };
  if (to === "paid") return { status: "paid", paidAt: on };
  return { status: to };
}
