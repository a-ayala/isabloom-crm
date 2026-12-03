import type { InvoiceStatus } from "./billing";
import { refuse } from "./refusal";

/**
 * Refuses to archive a Job or Client while any of its Invoices still counts towards the money
 * totals. Archived records are left out of every total, so the Florist voids them first.
 */
export function checkArchive(what: "job" | "client", invoices: readonly { status: InvoiceStatus }[]): void {
  if (invoices.some((i) => i.status !== "void")) {
    refuse(what === "job" ? "Void this job's invoices before archiving it." : "Void this client's invoices before archiving the client.");
  }
}

type Archivable = { id: string; archivedOn: string | null };

/**
 * The book as every page sees it: archived Clients and Jobs are left out, and so is everything
 * that belongs to them. An archived Client takes all their Jobs with them. `archived` lists what
 * was left out, for restoring; a Job archived with its Client is restored with the Client.
 */
export function withoutArchived<
  C extends Archivable,
  J extends Archivable & { clientId: string },
  I extends { jobId: string },
  P extends { jobId: string },
  D extends { jobId: string },
  K extends { clientId: string; jobId: string | null },
>(book: { clients: C[]; jobs: J[]; invoices: I[]; proposals: P[]; dayPlans: D[]; consultations: K[] }) {
  const goneClients = new Set(book.clients.filter((c) => c.archivedOn).map((c) => c.id));
  const goneJobs = new Set(book.jobs.filter((j) => j.archivedOn || goneClients.has(j.clientId)).map((j) => j.id));
  const keep = (r: { jobId: string | null }) => !r.jobId || !goneJobs.has(r.jobId);
  return {
    clients: book.clients.filter((c) => !goneClients.has(c.id)),
    jobs: book.jobs.filter((j) => !goneJobs.has(j.id)),
    invoices: book.invoices.filter(keep),
    proposals: book.proposals.filter(keep),
    dayPlans: book.dayPlans.filter(keep),
    consultations: book.consultations.filter((k) => !goneClients.has(k.clientId) && keep(k)),
    archived: {
      clients: book.clients.filter((c) => goneClients.has(c.id)),
      jobs: book.jobs.filter((j) => j.archivedOn && !goneClients.has(j.clientId)),
    },
  };
}
