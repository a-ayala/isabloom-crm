import type { IsoDate } from "./dates";
import type { InvoiceStatus } from "./invoice";
import type { InvoiceKind } from "./money";
import { refuse } from "./refusal";

/**
 * The kinds of Paper in a Couple's binder (ADR 0009). Each kind keeps its own facts and rules
 * in its own record, sharing its Paper's id. More kinds, such as files or inspiration, can come later.
 */
export const PAPER_KINDS = ["enquiry", "note", "proposal", "invoice", "day", "link"] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];

/** A Note's title: what the Florist called it, or "Untitled note". */
export const noteTitle = (title: string | null) => title?.trim() || "Untitled note";

/** A Link's address, checked: it must be a web address, and "www.…" gets https:// in front. */
export function linkUrl(typed: string): string {
  const s = typed.trim();
  if (!s) refuse("Paste the link's address.");
  const withScheme = /^https?:\/\//i.test(s) ? s : `https://${s}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return refuse("That doesn't look like a web address.");
  }
  if (!url.hostname.includes(".")) refuse("That doesn't look like a web address.");
  return url.toString();
}

/** A Link's title: what the Florist called it, or the site it points to. */
export const linkTitle = (title: string | null, url: string) => title?.trim() || new URL(url).hostname.replace(/^www\./, "");

/** Every Paper's envelope: whose binder it is in, its kind, and when it was made and last changed. */
export interface Paper {
  id: string;
  coupleId: string;
  kind: PaperKind;
  /** The Florist's own title, for Notes and Links. The other kinds are titled by their facts. */
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The Papers and each kind's records, which share their Paper's id. */
export interface PaperBook {
  papers: readonly Paper[];
  enquiries: readonly { id: string; message: string | null }[];
  notes: readonly { id: string; body: string | null }[];
  proposals: readonly { id: string; sentOn: IsoDate | null }[];
  invoices: readonly { id: string; number: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number; dueOn: IsoDate | null }[];
  daySheets: readonly { id: string; ceremonyTime: string | null }[];
  links: readonly { id: string; url: string }[];
}

type Envelope = { id: string; createdAt: string; updatedAt: string };
export type BinderPaper = Envelope &
  (
    | { kind: "enquiry"; message: string | null }
    | { kind: "note"; title: string; body: string | null }
    | { kind: "proposal"; sentOn: IsoDate | null }
    | { kind: "invoice"; number: string; invoiceKind: InvoiceKind; status: InvoiceStatus; amountPence: number; dueOn: IsoDate | null }
    | { kind: "day"; ceremonyTime: string | null }
    | { kind: "link"; title: string; url: string }
  );

/**
 * The Papers in a Couple's binder, in the order they were made, so the binder reads as their
 * story: the enquiry, notes, the proposal, the invoices, the day. Each comes with its kind's
 * facts. A void Invoice stays, so nothing silently disappears.
 */
export function binderPapers(coupleId: string, book: PaperBook): BinderPaper[] {
  const out: BinderPaper[] = [];
  const mine = book.papers.filter((p) => p.coupleId === coupleId).toSorted((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  for (const p of mine) {
    const envelope = { id: p.id, createdAt: p.createdAt, updatedAt: p.updatedAt };
    const of = <R extends { id: string }>(rows: readonly R[]) => rows.find((r) => r.id === p.id);
    switch (p.kind) {
      case "enquiry": {
        const e = of(book.enquiries);
        if (e) out.push({ ...envelope, kind: "enquiry", message: e.message });
        break;
      }
      case "note": {
        const n = of(book.notes);
        if (n) out.push({ ...envelope, kind: "note", title: noteTitle(p.title), body: n.body });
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
      case "link": {
        const l = of(book.links);
        if (l) out.push({ ...envelope, kind: "link", title: linkTitle(p.title, l.url), url: l.url });
        break;
      }
    }
  }
  return out;
}
