import type { InvoiceStatus } from "./invoice";
import { refuse } from "./refusal";

/**
 * Refuses to archive a Wedding or Client while any of its Invoices is outstanding (a draft,
 * or sent and not paid). Paid Invoices are fine: they stay in the money figures.
 */
export function checkArchive(what: "wedding" | "client", invoices: readonly { status: InvoiceStatus }[]): void {
  if (invoices.some((i) => i.status === "draft" || i.status === "sent")) {
    refuse(`Settle this ${what}'s invoices before archiving: void any drafts, and mark sent ones paid or void.`);
  }
}

type Archivable = { id: string; archivedOn: string | null };

/**
 * The book as every page sees it: archived Clients and Weddings are left out, with everything
 * that belongs to them, except paid Invoices, which stay in the money figures. An archived
 * Client takes their Weddings with them. `archived` lists what was left out, for restoring.
 */
export function withoutArchived<
  C extends Archivable,
  W extends Archivable & { clientId: string },
  I extends { weddingId: string; status: InvoiceStatus },
  M extends { weddingId: string },
  P extends { weddingId: string },
>(book: { clients: C[]; weddings: W[]; invoices: I[]; meetings: M[]; proposals: P[] }) {
  const goneClients = new Set(book.clients.filter((c) => c.archivedOn).map((c) => c.id));
  const goneWeddings = new Set(book.weddings.filter((w) => w.archivedOn || goneClients.has(w.clientId)).map((w) => w.id));
  const keep = (r: { weddingId: string }) => !goneWeddings.has(r.weddingId);
  return {
    clients: book.clients.filter((c) => !goneClients.has(c.id)),
    weddings: book.weddings.filter((w) => !goneWeddings.has(w.id)),
    invoices: book.invoices.filter((i) => i.status === "paid" || keep(i)),
    meetings: book.meetings.filter(keep),
    proposals: book.proposals.filter(keep),
    archived: {
      clients: book.clients.filter((c) => goneClients.has(c.id)),
      weddings: book.weddings.filter((w) => w.archivedOn && !goneClients.has(w.clientId)),
    },
  };
}
