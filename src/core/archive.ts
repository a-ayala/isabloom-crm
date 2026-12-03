import type { InvoiceStatus } from "./billing";
import { refuse } from "./refusal";

/**
 * Refuses to archive a Job, Contract or Client while any of its Invoices is outstanding (a
 * draft, or sent and not paid). Paid Invoices are fine: they stay in the money totals.
 */
export function checkArchive(what: "job" | "contract" | "client", invoices: readonly { status: InvoiceStatus }[]): void {
  if (invoices.some((i) => i.status === "draft" || i.status === "sent")) {
    const whose = what === "client" ? "this client's" : `this ${what}'s`;
    refuse(`Settle ${whose} invoices before archiving: void any drafts, and mark sent ones paid or void.`);
  }
}

type Archivable = { id: string; archivedOn: string | null };
type Owned = { jobId: string | null; contractId: string | null };

/**
 * The book as every page sees it: archived Clients, Contracts and Jobs are left out, and so is
 * everything that belongs to them, except paid Invoices, which stay in the money totals. An archived Client takes their Contracts and Jobs with them,
 * and an archived Contract takes its own Jobs. `archived` lists what was left out, for
 * restoring; anything archived along with its Client or Contract comes back with it.
 */
export function withoutArchived<
  C extends Archivable,
  K extends Archivable & { clientId: string },
  J extends Archivable & { clientId: string; contractId: string | null },
  I extends Owned & { status: InvoiceStatus },
  Q extends Owned,
  P extends { jobId: string },
  D extends { jobId: string },
  N extends Owned & { clientId: string },
>(book: { clients: C[]; contracts: K[]; jobs: J[]; invoices: I[]; quotes: Q[]; proposals: P[]; dayPlans: D[]; consultations: N[] }) {
  const goneClients = new Set(book.clients.filter((c) => c.archivedOn).map((c) => c.id));
  const goneContracts = new Set(book.contracts.filter((k) => k.archivedOn || goneClients.has(k.clientId)).map((k) => k.id));
  const goneJobs = new Set(
    book.jobs.filter((j) => j.archivedOn || goneClients.has(j.clientId) || (j.contractId && goneContracts.has(j.contractId))).map((j) => j.id),
  );
  const keep = (r: { jobId: string | null; contractId?: string | null }) =>
    !(r.jobId && goneJobs.has(r.jobId)) && !(r.contractId && goneContracts.has(r.contractId));
  return {
    clients: book.clients.filter((c) => !goneClients.has(c.id)),
    contracts: book.contracts.filter((k) => !goneContracts.has(k.id)),
    jobs: book.jobs.filter((j) => !goneJobs.has(j.id)),
    invoices: book.invoices.filter((i) => i.status === "paid" || keep(i)),
    quotes: book.quotes.filter(keep),
    proposals: book.proposals.filter(keep),
    dayPlans: book.dayPlans.filter(keep),
    consultations: book.consultations.filter((n) => !goneClients.has(n.clientId) && keep(n)),
    archived: {
      clients: book.clients.filter((c) => goneClients.has(c.id)),
      contracts: book.contracts.filter((k) => k.archivedOn && !goneClients.has(k.clientId)),
      jobs: book.jobs.filter((j) => j.archivedOn && !goneClients.has(j.clientId) && !(j.contractId && goneContracts.has(j.contractId))),
    },
  };
}
