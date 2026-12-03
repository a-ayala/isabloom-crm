import { addDays, type IsoDate } from "./dates";
import { invoiceState, type InvoiceStatus } from "./invoice";
import { checkInDue, type MeetingPurpose } from "./meeting";
import { expectedIncome, finalBalancePence, revenue, unbilled, type InvoiceKind, type MoneyInvoice } from "./money";
import { isBooked, isLost, STAGES, type Stage } from "./wedding";

/** Days before the wedding that "Final balance due" starts to show, about six weeks. */
export const FINAL_DUE_DAYS = 42;

export interface DashboardWedding {
  id: string;
  title: string;
  stage: Stage;
  lostOn: IsoDate | null;
  date: IsoDate | null;
  /** The Proposal total today, or null before there is one. */
  valuePence: number | null;
}

export interface DashboardInvoice extends MoneyInvoice {
  weddingId: string;
  label: string;
  dueOn: IsoDate | null;
  paidAt: string | null;
}

export interface DashboardBook {
  enquiries: readonly { id: string; name: string; weddingId: string | null; closedOn: IsoDate | null }[];
  weddings: readonly DashboardWedding[];
  invoices: readonly DashboardInvoice[];
  meetings: readonly { weddingId: string; purpose: MeetingPurpose }[];
}

/**
 * Whether a Wedding's Final balance is due to be invoiced: it is Booked, the day is at most six
 * weeks away, and no Final balance Invoice exists yet. The CRM only shows it.
 */
export function finalDue(w: DashboardWedding, invoices: readonly MoneyInvoice[], today: IsoDate): boolean {
  if (!isBooked(w) || w.stage === "done" || !w.date || today < addDays(w.date, -FINAL_DUE_DAYS)) return false;
  return !invoices.some((i) => i.kind === "final" && i.status !== "void");
}

export type Attention =
  | { kind: "overdue"; weddingId: string; label: string; pence: number; date: IsoDate | null }
  | { kind: "check_in"; weddingId: string; label: string; date: IsoDate }
  | { kind: "final_due"; weddingId: string; label: string; pence: number | null; date: IsoDate }
  | { kind: "unbilled"; weddingId: string; label: string; pence: number }
  | { kind: "enquiry"; enquiryId: string; label: string };

const ORDER: Attention["kind"][] = ["overdue", "check_in", "final_due", "unbilled", "enquiry"];

/**
 * What the dashboard shows: what needs attention, the pipeline of weddings at each Stage with
 * their value, and the money. It only points things out: nothing here changes a record.
 */
export function dashboard(book: DashboardBook, today: IsoDate) {
  const invoicesOf = (id: string) => book.invoices.filter((i) => i.weddingId === id);
  const attention: Attention[] = [];

  for (const i of book.invoices) {
    if (invoiceState(i, today) === "overdue") attention.push({ kind: "overdue", weddingId: i.weddingId, label: i.label, pence: i.amountPence, date: i.dueOn });
  }
  for (const w of book.weddings) {
    const mine = invoicesOf(w.id);
    if (checkInDue(w, book.meetings.filter((m) => m.weddingId === w.id), today)) attention.push({ kind: "check_in", weddingId: w.id, label: w.title, date: w.date! });
    if (finalDue(w, mine, today)) attention.push({ kind: "final_due", weddingId: w.id, label: w.title, pence: w.valuePence == null ? null : finalBalancePence(w.valuePence, mine), date: w.date! });
    const gap = isLost(w) ? null : unbilled(w.valuePence, mine);
    if (gap) attention.push({ kind: "unbilled", weddingId: w.id, label: w.title, pence: gap });
  }
  for (const e of book.enquiries) {
    if (!e.weddingId && !e.closedOn) attention.push({ kind: "enquiry", enquiryId: e.id, label: e.name });
  }
  attention.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind));

  const open = book.weddings.filter((w) => !isLost(w));
  const pipeline = STAGES.map((stage) => {
    const at = open.filter((w) => w.stage === stage);
    return { stage, count: at.length, valuePence: at.reduce((s, w) => s + (w.valuePence ?? 0), 0) };
  });

  const paidOn = (from: IsoDate) =>
    revenue(book.invoices.filter((i) => i.status === "paid" && i.paidAt && i.paidAt.slice(0, 10) >= from && i.paidAt.slice(0, 10) <= today)).paidPence;
  const money = {
    paidThisMonthPence: paidOn(`${today.slice(0, 7)}-01`),
    paidThisYearPence: paidOn(`${today.slice(0, 4)}-01-01`),
    outstandingPence: revenue(book.invoices).outstandingPence,
    expectedPence: book.weddings.reduce((s, w) => s + expectedIncome({ label: w.title, valuePence: w.valuePence, lostOn: w.lostOn }, invoicesOf(w.id)).pence, 0),
  };

  return { attention, pipeline, money };
}

export type Dashboard = ReturnType<typeof dashboard>;
export type { InvoiceKind, InvoiceStatus };
