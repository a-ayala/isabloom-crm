import type { IsoDate } from "./dates";
import type { InvoiceKind } from "./money";
import type { InvoiceStatus } from "./invoice";
import type { MeetingPurpose } from "./meeting";
import { revenue } from "./money";
import { isLost, STAGES, type Stage } from "./wedding";

/** The Weddings Folders on the Studio, in order: open Enquiries, then one for each Stage (ADR 0008). */
export const FOLDERS = ["enquiries", ...STAGES] as const;
export type Folder = (typeof FOLDERS)[number];
export const isFolder = (s: string): s is Folder => (FOLDERS as readonly string[]).includes(s);

export interface FolderBook {
  enquiries: readonly { id: string; name: string; date: IsoDate | null; roughDate: string | null; venue: string | null; weddingId: string | null; closedOn: IsoDate | null; createdAt: string }[];
  weddings: readonly { id: string; title: string; stage: Stage; lostOn: IsoDate | null; date: IsoDate | null; roughDate: string | null; venue: string | null; valuePence: number | null }[];
  invoices: readonly { weddingId: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number }[];
}

/** A Client as filed in a Folder: an open Enquiry, or a Wedding with its value and what is paid. */
export interface FiledClient {
  kind: "enquiry" | "wedding";
  id: string;
  title: string;
  date: IsoDate | null;
  roughDate: string | null;
  venue: string | null;
  valuePence: number | null;
  paidPence: number;
}

const soonest = (a: FiledClient, b: FiledClient) => (a.date === b.date ? 0 : a.date == null ? 1 : b.date == null ? -1 : a.date < b.date ? -1 : 1);

/**
 * Every Folder with the Clients filed in it. Enquiries are newest first; weddings are soonest
 * first with undated ones last, except Done, which is most recent first. Lost Weddings and
 * Closed or Converted Enquiries are in no Folder.
 */
export function studioFolders(book: FolderBook): { folder: Folder; clients: FiledClient[] }[] {
  const enquiries: FiledClient[] = book.enquiries
    .filter((e) => !e.weddingId && !e.closedOn)
    .toSorted((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0))
    .map((e) => ({ kind: "enquiry", id: e.id, title: e.name, date: e.date, roughDate: e.roughDate, venue: e.venue, valuePence: null, paidPence: 0 }));
  const open = book.weddings.filter((w) => !isLost(w));
  const filed = (stage: Stage): FiledClient[] => {
    const at = open
      .filter((w) => w.stage === stage)
      .map((w): FiledClient => ({
        kind: "wedding",
        id: w.id,
        title: w.title,
        date: w.date,
        roughDate: w.roughDate,
        venue: w.venue,
        valuePence: w.valuePence,
        paidPence: revenue(book.invoices.filter((i) => i.weddingId === w.id)).paidPence,
      }))
      .toSorted(soonest);
    return stage === "done" ? at.toReversed() : at;
  };
  return [{ folder: "enquiries", clients: enquiries }, ...STAGES.map((stage) => ({ folder: stage, clients: filed(stage) }))];
}

/** What moving a Client to another Folder does, or null where it can't go. */
export type FolderMove = { kind: "stage"; stage: Stage } | { kind: "convert" };

/**
 * A Wedding moves to any other Stage's Folder. An open Enquiry moves only to Consultations,
 * which Converts it. Nothing goes back into Enquiries.
 */
export function folderMove(kind: FiledClient["kind"], from: Folder, to: Folder): FolderMove | null {
  if (from === to || to === "enquiries") return null;
  if (kind === "enquiry") return to === "consultation" ? { kind: "convert" } : null;
  return { kind: "stage", stage: to };
}

export interface DocumentFacts {
  notes: string | null;
  meetings: readonly { id: string; purpose: MeetingPurpose; date: IsoDate }[];
  proposal: { id: string; sentOn: IsoDate | null; valuePence: number | null } | null;
  invoices: readonly { id: string; number: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number }[];
  day: { ceremonyTime: string | null; arrivalTime: string | null; takedown: string | null; venueContact: string | null; dayNotes: string | null; customDetails: readonly { label: string; value: string }[] };
}

export type ClientDocument =
  | { kind: "notes" }
  | { kind: "meeting"; id: string; purpose: MeetingPurpose; date: IsoDate }
  | { kind: "proposal"; id: string; sentOn: IsoDate | null; valuePence: number | null }
  | { kind: "invoice"; id: string; number: string; invoiceKind: InvoiceKind; status: InvoiceStatus; amountPence: number }
  | { kind: "day" };

/**
 * The Documents in a Wedding's folder, in the order she works through them: notes, Meetings,
 * the Proposal, Invoices (void ones too, so nothing silently disappears), then the day. A kind
 * with nothing written yet is left out; the page offers to start it instead.
 */
export function clientDocuments(f: DocumentFacts): ClientDocument[] {
  const docs: ClientDocument[] = [];
  if (f.notes?.trim()) docs.push({ kind: "notes" });
  for (const m of f.meetings) docs.push({ kind: "meeting", id: m.id, purpose: m.purpose, date: m.date });
  if (f.proposal) docs.push({ kind: "proposal", ...f.proposal });
  for (const i of f.invoices) docs.push({ kind: "invoice", id: i.id, number: i.number, invoiceKind: i.kind, status: i.status, amountPence: i.amountPence });
  const d = f.day;
  if (d.ceremonyTime || d.arrivalTime || d.takedown || d.venueContact || d.dayNotes?.trim() || d.customDetails.some((c) => c.label || c.value)) docs.push({ kind: "day" });
  return docs;
}
