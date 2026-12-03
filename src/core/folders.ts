import type { IsoDate } from "./dates";
import type { InvoiceKind } from "./money";
import type { InvoiceStatus } from "./invoice";
import { revenue } from "./money";
import { FOLDERS, type Folder } from "./couple";

export interface FolderBook {
  couples: readonly {
    id: string;
    names: string;
    folder: Folder;
    date: IsoDate | null;
    roughDate: string | null;
    venue: string | null;
    valuePence: number | null;
    createdAt: string;
  }[];
  invoices: readonly { coupleId: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number }[];
}

/** A Couple's binder as it sits in a Folder, with its value and what is paid. */
export interface BinderInFolder {
  id: string;
  names: string;
  date: IsoDate | null;
  roughDate: string | null;
  venue: string | null;
  valuePence: number | null;
  paidPence: number;
}

/** What a Folder holds, at a glance: how many Couples, their value together, and what they have paid. */
export interface FolderFigures {
  count: number;
  valuePence: number;
  paidPence: number;
}

const soonest = (a: { date: IsoDate | null }, b: { date: IsoDate | null }) =>
  a.date === b.date ? 0 : a.date == null ? 1 : b.date == null ? -1 : a.date < b.date ? -1 : 1;
const newest = (a: { createdAt: string }, b: { createdAt: string }) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

/**
 * Every Folder with the Couples filed in it and its figures. Enquiring is newest first, like a
 * pile of post; Done and Lost are most recent first; the rest are soonest first with undated
 * ones last.
 */
export function studioFolders(book: FolderBook): { folder: Folder; couples: BinderInFolder[]; figures: FolderFigures }[] {
  return FOLDERS.map((folder) => {
    const at = book.couples.filter((c) => c.folder === folder);
    const sorted = folder === "enquiring" ? at.toSorted(newest) : folder === "done" || folder === "lost" ? at.toSorted(soonest).toReversed() : at.toSorted(soonest);
    const couples = sorted.map(
      (c): BinderInFolder => ({
        id: c.id,
        names: c.names,
        date: c.date,
        roughDate: c.roughDate,
        venue: c.venue,
        valuePence: c.valuePence,
        paidPence: revenue(book.invoices.filter((i) => i.coupleId === c.id)).paidPence,
      }),
    );
    const figures = { count: couples.length, valuePence: couples.reduce((s, c) => s + (c.valuePence ?? 0), 0), paidPence: couples.reduce((s, c) => s + c.paidPence, 0) };
    return { folder, couples, figures };
  });
}
