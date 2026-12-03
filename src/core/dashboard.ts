import { addDays, type IsoDate } from "./dates";
import { invoiceState, type InvoiceStatus } from "./invoice";
import { checkInDue, type MeetingPurpose } from "./meeting";
import { expectedIncome, finalBalancePence, revenue, unbilled, type InvoiceKind, type MoneyInvoice } from "./money";
import { isLost, type Folder } from "./couple";

/** Days before the wedding that "Final balance due" starts to show, about six weeks. */
export const FINAL_DUE_DAYS = 42;

export interface DashboardCouple {
  id: string;
  names: string;
  folder: Folder;
  date: IsoDate | null;
  /** The Proposal total today, or null before there is one. */
  valuePence: number | null;
}

export interface DashboardInvoice extends MoneyInvoice {
  coupleId: string;
  label: string;
  dueOn: IsoDate | null;
  paidAt: string | null;
}

export interface DashboardBook {
  couples: readonly DashboardCouple[];
  invoices: readonly DashboardInvoice[];
  meetings: readonly { coupleId: string; purpose: MeetingPurpose }[];
}

/**
 * Whether a Couple's Final balance is due to be invoiced: it is Booked, the day is at most six
 * weeks away, and no Final balance Invoice exists yet. The CRM only shows it.
 */
export function finalDue(w: DashboardCouple, invoices: readonly MoneyInvoice[], today: IsoDate): boolean {
  if (w.folder !== "booked" || !w.date || today < addDays(w.date, -FINAL_DUE_DAYS)) return false;
  return !invoices.some((i) => i.kind === "final" && i.status !== "void");
}

export type Attention =
  | { kind: "overdue"; coupleId: string; label: string; pence: number; date: IsoDate | null }
  | { kind: "check_in"; coupleId: string; label: string; date: IsoDate }
  | { kind: "final_due"; coupleId: string; label: string; pence: number | null; date: IsoDate }
  | { kind: "unbilled"; coupleId: string; label: string; pence: number }
  | { kind: "enquiry"; coupleId: string; label: string };

const ORDER: Attention["kind"][] = ["overdue", "check_in", "final_due", "unbilled", "enquiry"];

/**
 * What the Studio shows beside the Folders: what needs attention, and the money. It only points
 * things out: nothing here changes a record.
 */
export function dashboard(book: DashboardBook, today: IsoDate) {
  const invoicesOf = (id: string) => book.invoices.filter((i) => i.coupleId === id);
  const attention: Attention[] = [];

  for (const i of book.invoices) {
    if (invoiceState(i, today) === "overdue") attention.push({ kind: "overdue", coupleId: i.coupleId, label: i.label, pence: i.amountPence, date: i.dueOn });
  }
  for (const w of book.couples) {
    const mine = invoicesOf(w.id);
    if (checkInDue(w, book.meetings.filter((m) => m.coupleId === w.id), today)) attention.push({ kind: "check_in", coupleId: w.id, label: w.names, date: w.date! });
    if (finalDue(w, mine, today)) attention.push({ kind: "final_due", coupleId: w.id, label: w.names, pence: w.valuePence == null ? null : finalBalancePence(w.valuePence, mine), date: w.date! });
    const gap = isLost(w) ? null : unbilled(w.valuePence, mine);
    if (gap) attention.push({ kind: "unbilled", coupleId: w.id, label: w.names, pence: gap });
    if (w.folder === "enquiring") attention.push({ kind: "enquiry", coupleId: w.id, label: w.names });
  }
  attention.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

  const paidOn = (from: IsoDate) =>
    revenue(book.invoices.filter((i) => i.status === "paid" && i.paidAt && i.paidAt.slice(0, 10) >= from && i.paidAt.slice(0, 10) <= today)).paidPence;
  const money = {
    paidThisMonthPence: paidOn(`${today.slice(0, 7)}-01`),
    paidThisYearPence: paidOn(`${today.slice(0, 4)}-01-01`),
    outstandingPence: revenue(book.invoices).outstandingPence,
    expectedPence: book.couples.reduce((s, w) => s + expectedIncome({ label: w.names, valuePence: w.valuePence, lost: isLost(w) }, invoicesOf(w.id)).pence, 0),
  };

  return { attention, money };
}

export type Dashboard = ReturnType<typeof dashboard>;
export type { InvoiceKind, InvoiceStatus };
