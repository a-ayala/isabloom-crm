import type { InvoiceStatus } from "./invoice";
import { refuse } from "./refusal";

/**
 * Refuses to archive a Couple while any of their Invoices is outstanding (a draft, or sent and
 * not paid). Paid Invoices are fine: they stay in the money figures.
 */
export function checkArchive(invoices: readonly { status: InvoiceStatus }[]): void {
  if (invoices.some((i) => i.status === "draft" || i.status === "sent")) {
    refuse("Settle this couple's invoices before archiving: void any drafts, and mark sent ones paid or void.");
  }
}

type Archivable = { id: string; archivedOn: string | null };

/**
 * The book as every page sees it: archived Couples are left out, with everything that belongs
 * to them, except paid Invoices, which stay in the money figures. `archived` lists them, for restoring.
 */
export function withoutArchived<
  C extends Archivable,
  I extends { coupleId: string; status: InvoiceStatus },
  M extends { coupleId: string },
  P extends { coupleId: string },
>(book: { couples: C[]; invoices: I[]; meetings: M[]; proposals: P[] }) {
  const gone = new Set(book.couples.filter((c) => c.archivedOn).map((c) => c.id));
  const keep = (r: { coupleId: string }) => !gone.has(r.coupleId);
  return {
    couples: book.couples.filter((c) => !gone.has(c.id)),
    invoices: book.invoices.filter((i) => i.status === "paid" || keep(i)),
    meetings: book.meetings.filter(keep),
    proposals: book.proposals.filter(keep),
    archived: book.couples.filter((c) => gone.has(c.id)),
  };
}
