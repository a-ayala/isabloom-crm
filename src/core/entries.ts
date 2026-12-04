import type { IsoDate } from "./dates";
import type { InvoiceStatus } from "./invoice";
import type { InvoiceKind } from "./money";
import { refuse } from "./refusal";

/**
 * The kinds of Entry in a Couple's binder (ADR 0009). Each kind keeps its own facts and rules
 * in its own record, sharing its Entry's id. More kinds, such as files or inspiration, can come later.
 */
export const ENTRY_KINDS = ["enquiry", "note", "proposal", "invoice", "day", "link"] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];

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

/** Every Entry's envelope: whose binder it is in, its kind, and when it was made and last changed. */
export interface Entry {
  id: string;
  coupleId: string;
  kind: EntryKind;
  /** The Florist's own title, for Notes and Links. The other kinds are titled by their facts. */
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The Entries and each kind's records, which share their Entry's id. */
export interface EntryBook {
  entries: readonly Entry[];
  enquiries: readonly { id: string; message: string | null }[];
  notes: readonly { id: string; body: string | null }[];
  proposals: readonly { id: string; paletteColours: readonly string[] }[];
  invoices: readonly { id: string; number: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number; dueOn: IsoDate | null; depositDueOn?: IsoDate | null; depositPaidAt?: string | null }[];
  daySheets: readonly { id: string; ceremonyTime: string | null }[];
  links: readonly { id: string; url: string }[];
}

type Envelope = { id: string; createdAt: string; updatedAt: string };
export type BinderEntry = Envelope &
  (
    | { kind: "enquiry"; message: string | null }
    | { kind: "note"; title: string; body: string | null }
    | { kind: "proposal"; paletteColours: readonly string[] }
    | { kind: "invoice"; number: string; invoiceKind: InvoiceKind; status: InvoiceStatus; amountPence: number; dueOn: IsoDate | null; depositDueOn: IsoDate | null; depositPaidAt: string | null }
    | { kind: "day"; ceremonyTime: string | null }
    | { kind: "link"; title: string; url: string }
  );

/**
 * The Entries in a Couple's binder, the most recently made or changed first, so what she was
 * last working on is at the front. Each comes with its kind's facts. A void Invoice stays, so
 * nothing silently disappears.
 */
export function binderEntries(coupleId: string, book: EntryBook): BinderEntry[] {
  const out: BinderEntry[] = [];
  const latest = (p: Entry) => (p.updatedAt > p.createdAt ? p.updatedAt : p.createdAt);
  const mine = book.entries.filter((p) => p.coupleId === coupleId).toSorted((a, b) => latest(b).localeCompare(latest(a)) || b.createdAt.localeCompare(a.createdAt));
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
        if (r) out.push({ ...envelope, kind: "proposal", paletteColours: r.paletteColours });
        break;
      }
      case "invoice": {
        const i = of(book.invoices);
        if (i) out.push({ ...envelope, kind: "invoice", number: i.number, invoiceKind: i.kind, status: i.status, amountPence: i.amountPence, dueOn: i.dueOn, depositDueOn: i.depositDueOn ?? null, depositPaidAt: i.depositPaidAt ?? null });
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

/** A kind of Entry the binder holds, and how many of it. */
export interface KindInBinder {
  kind: EntryKind;
  count: number;
}

/**
 * The binder's Entries as the Florist asks to see them: the kinds it holds (in the usual order of
 * kinds, so the filter doesn't jump about), and its Entries, only of one kind when she picks one.
 * A kind the binder doesn't hold, or a made-up one, shows them all.
 */
export function filterBinder(entries: readonly BinderEntry[], asked: string | null): { kinds: KindInBinder[]; kind: EntryKind | null; shown: BinderEntry[] } {
  const kinds = ENTRY_KINDS.map((kind) => ({ kind, count: entries.filter((e) => e.kind === kind).length })).filter((k) => k.count > 0);
  const kind = kinds.find((k) => k.kind === asked)?.kind ?? null;
  return { kinds, kind, shown: kind ? entries.filter((e) => e.kind === kind) : [...entries] };
}
