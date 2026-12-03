import type { IsoDate } from "./dates";
import type { InvoiceStatus } from "./invoice";
import type { MeetingPurpose } from "./meeting";
import type { InvoiceKind } from "./money";

/**
 * The kinds of Paper in a Wedding's folder (ADR 0008). The app makes and keeps every Paper
 * itself; nothing is uploaded. Each kind keeps its own facts and rules in its own record.
 */
export const PAPER_KINDS = ["note", "meeting", "proposal", "invoice", "day"] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];

/** The title of the Note a new enquiry's message becomes. */
export const ENQUIRY_NOTE_TITLE = "Their enquiry";

/** A Note's title: what the Florist called it, or "Untitled note". */
export const noteTitle = (title: string | null) => title?.trim() || "Untitled note";

/** Every Paper's envelope: whose folder it is in, its kind, and when it was made and last changed. */
export interface Paper {
  id: string;
  weddingId: string;
  kind: PaperKind;
  /** The Florist's own title. Only Notes have one; the other kinds are titled by their facts. */
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The Papers and each kind's records, which share their Paper's id. */
export interface PaperBook {
  papers: readonly Paper[];
  notes: readonly { id: string; body: string | null }[];
  meetings: readonly { id: string; purpose: MeetingPurpose; date: IsoDate }[];
  proposals: readonly { id: string; sentOn: IsoDate | null }[];
  invoices: readonly { id: string; number: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number; dueOn: IsoDate | null }[];
  daySheets: readonly { id: string; ceremonyTime: string | null }[];
}

type Envelope = { id: string; updatedAt: string };
export type FolderPaper = Envelope &
  (
    | { kind: "note"; title: string; body: string | null }
    | { kind: "meeting"; purpose: MeetingPurpose; date: IsoDate }
    | { kind: "proposal"; sentOn: IsoDate | null }
    | { kind: "invoice"; number: string; invoiceKind: InvoiceKind; status: InvoiceStatus; amountPence: number; dueOn: IsoDate | null }
    | { kind: "day"; ceremonyTime: string | null }
  );

/**
 * The Papers in a Wedding's folder, in the order they were made, so the folder reads as the
 * story of the wedding: their enquiry, the meetings, the proposal, the invoices, the day. Each
 * comes with its kind's facts. A void Invoice stays, so nothing silently disappears.
 */
export function folderPapers(weddingId: string, book: PaperBook): FolderPaper[] {
  const out: FolderPaper[] = [];
  const mine = book.papers.filter((p) => p.weddingId === weddingId).toSorted((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  for (const p of mine) {
    const envelope = { id: p.id, updatedAt: p.updatedAt };
    const of = <R extends { id: string }>(rows: readonly R[]) => rows.find((r) => r.id === p.id);
    switch (p.kind) {
      case "note": {
        const n = of(book.notes);
        if (n) out.push({ ...envelope, kind: "note", title: noteTitle(p.title), body: n.body });
        break;
      }
      case "meeting": {
        const m = of(book.meetings);
        if (m) out.push({ ...envelope, kind: "meeting", purpose: m.purpose, date: m.date });
        break;
      }
      case "proposal": {
        const r = of(book.proposals);
        if (r) out.push({ ...envelope, kind: "proposal", sentOn: r.sentOn });
        break;
      }
      case "invoice": {
        const i = of(book.invoices);
        if (i) out.push({ ...envelope, kind: "invoice", number: i.number, invoiceKind: i.kind, status: i.status, amountPence: i.amountPence, dueOn: i.dueOn });
        break;
      }
      case "day": {
        const d = of(book.daySheets);
        if (d) out.push({ ...envelope, kind: "day", ceremonyTime: d.ceremonyTime });
        break;
      }
    }
  }
  return out;
}
