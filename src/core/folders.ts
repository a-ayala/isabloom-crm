import type { IsoDate } from "./dates";
import type { InvoiceKind } from "./money";
import type { InvoiceStatus } from "./invoice";
import { revenue } from "./money";
import { isLost, STAGES, type Stage } from "./wedding";

/** The Folders on the Studio (ADR 0008): one for each Stage, so moving a Wedding to a Folder sets its Stage. */
export const FOLDERS = STAGES;
export type Folder = Stage;
export const isFolder = (s: string): s is Folder => (FOLDERS as readonly string[]).includes(s);

export interface FolderBook {
  weddings: readonly {
    id: string;
    title: string;
    stage: Stage;
    lostOn: IsoDate | null;
    date: IsoDate | null;
    roughDate: string | null;
    venue: string | null;
    valuePence: number | null;
    createdAt: string;
  }[];
  invoices: readonly { weddingId: string; kind: InvoiceKind; status: InvoiceStatus; amountPence: number }[];
}

/** A Wedding as filed in a Folder, with its value and what is paid. */
export interface FiledWedding {
  id: string;
  title: string;
  date: IsoDate | null;
  roughDate: string | null;
  venue: string | null;
  valuePence: number | null;
  paidPence: number;
}

const soonest = (a: { date: IsoDate | null }, b: { date: IsoDate | null }) =>
  a.date === b.date ? 0 : a.date == null ? 1 : b.date == null ? -1 : a.date < b.date ? -1 : 1;
const newest = (a: { createdAt: string }, b: { createdAt: string }) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

/**
 * Every Folder with the Weddings filed in it. Enquiries are newest first, like a pile of post;
 * the rest are soonest first with undated ones last, except Done, which is most recent first.
 * Lost Weddings are in no Folder.
 */
export function studioFolders(book: FolderBook): { folder: Folder; weddings: FiledWedding[] }[] {
  const open = book.weddings.filter((w) => !isLost(w));
  return FOLDERS.map((folder) => {
    const at = open.filter((w) => w.stage === folder);
    const sorted = folder === "enquiry" ? at.toSorted(newest) : folder === "done" ? at.toSorted(soonest).toReversed() : at.toSorted(soonest);
    const weddings = sorted.map(
      (w): FiledWedding => ({
        id: w.id,
        title: w.title,
        date: w.date,
        roughDate: w.roughDate,
        venue: w.venue,
        valuePence: w.valuePence,
        paidPence: revenue(book.invoices.filter((i) => i.weddingId === w.id)).paidPence,
      }),
    );
    return { folder, weddings };
  });
}
