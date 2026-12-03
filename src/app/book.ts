import { jobRevenue, withoutArchived, type Pause, type VisitMove } from "@/core";
import type { Row, Store } from "./store";

export type Client = Row<"clients">;
export type Venue = Row<"venues">;
export type JobRow = Row<"jobs">;
/** A Job as pages see it: its Venue's name in place of the id. */
export type Job = JobRow & { venue: string | null };
export type ContractRow = Row<"contracts">;
/** A Contract as pages see it: its Venue's name, and its Schedule changes. `type` lets the Pipeline rules read it like a Job. */
export type Contract = ContractRow & { type: "contract"; venue: string | null; skipped: string[]; pauses: (Pause & { id: string })[]; moves: VisitMove[] };
export type DayPlan = Row<"dayPlans">;
export type Invoice = Row<"invoices">;
export type Proposal = Row<"proposals">;
export type Quote = Row<"quotes">;
export type Consultation = Row<"consultations">;
export type TimeOffRow = Row<"timeOff">;
export type InvoiceKind = Invoice["kind"];
export type InvoiceStatus = Invoice["status"];

/** Whose a Quote, Invoice or Consultation is: a Job's or a Contract's. It doubles as the match for finding them. */
export type Owner = { jobId: string } | { contractId: string };

/** Whether a row with jobId/contractId belongs to this owner. */
export const owns = (owner: Owner, row: { jobId: string | null; contractId: string | null }) =>
  "jobId" in owner ? row.jobId === owner.jobId : row.contractId === owner.contractId;

/** Rows in order of a column, blanks first (as SQLite sorts them). */
const by =
  <T>(key: keyof T, dir: 1 | -1 = 1) =>
  (a: T, b: T) => {
    const x = a[key] as unknown as string | null;
    const y = b[key] as unknown as string | null;
    if (x === y) return 0;
    if (x == null) return -dir;
    if (y == null) return dir;
    return (x < y ? -1 : 1) * dir;
  };

/**
 * The whole book. The business is small, so pages load it in one go and compute from it.
 * Archived Clients, Contracts and Jobs, and everything that belongs to them, are left out
 * (see `withoutArchived`); `archived` lists them for the Archive page to restore.
 */
export async function loadBook(store: Store) {
  const r = await store.load([
    "clients",
    "contracts",
    "jobs",
    "skippedVisits",
    "contractPauses",
    "visitMoves",
    "dayPlans",
    "invoices",
    "proposals",
    "quotes",
    "consultations",
    "venues",
    "timeOff",
  ]);
  const venues = r.venues.sort(by("name"));
  const venueOf = (id: string | null) => (id ? (venues.find((v) => v.id === id)?.name ?? null) : null);
  const pauses = r.contractPauses.sort(by("from"));
  const jobs: Job[] = r.jobs.map((j) => ({ ...j, venue: venueOf(j.venueId) }));
  const contracts: Contract[] = r.contracts.map((k) => ({
    ...k,
    type: "contract" as const,
    venue: venueOf(k.venueId),
    skipped: r.skippedVisits.filter((s) => s.contractId === k.id).map((s) => s.date),
    pauses: pauses.filter((p) => p.contractId === k.id).map((p) => ({ id: p.id, from: p.from, to: p.to })),
    moves: r.visitMoves.filter((m) => m.contractId === k.id).map((m) => ({ from: m.from, to: m.to })),
  }));
  return {
    ...withoutArchived({
      clients: r.clients.sort(by("name")),
      contracts,
      jobs,
      invoices: r.invoices.sort(by("createdAt", -1)),
      quotes: r.quotes.sort(by("createdAt")),
      proposals: r.proposals,
      dayPlans: r.dayPlans,
      consultations: r.consultations.sort(by("date")),
    }),
    venues,
    timeOff: r.timeOff.sort(by("from")),
  };
}
export type Book = Awaited<ReturnType<typeof loadBook>>;

export const revenueOf = (book: Book, owner: Owner) => jobRevenue(book.invoices.filter((i) => owns(owner, i)));
