import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import {
  billsVisits,
  changeInvoiceStatus,
  checkArchive,
  checkContractJob,
  checkNewInvoice,
  checkPriceTyped,
  checkQuoteRemovable,
  checkSchedule,
  checkTakesProposal,
  checkTakesQuote,
  checkTimeOff,
  checkVisitMove,
  checkVisitSkip,
  defaultTitle,
  initialStage,
  jobRevenue,
  markLost,
  moveStage,
  newConsultation,
  proposalStatusChange,
  quoteStatusChange,
  quoteTotal,
  readSections,
  readyToInvoice,
  refuse,
  reopen,
  valueOnSave,
  venueKey,
  venueName,
  withoutArchived,
  type ConsultationMode,
  DEFAULT_DEPOSIT_PERCENT,
  type InvoiceStatusTarget,
  type IsoDate,
  type JobType,
  type LostReason,
  type Pause,
  type ProposalStatus,
  type QuoteChoice,
  type QuoteLine,
  type Schedule,
  type VisitMove,
} from "@/core";
import * as t from "@/db/schema";
import { db } from "./db";

export type Client = typeof t.clients.$inferSelect;
export type Venue = typeof t.venues.$inferSelect;
export type JobRow = typeof t.jobs.$inferSelect;
/** A Job as pages see it: its Venue's name in place of the id. */
export type Job = JobRow & { venue: string | null };
export type ContractRow = typeof t.contracts.$inferSelect;
/** A Contract as pages see it: its Venue's name, and its Schedule changes. `type` lets the Pipeline rules read it like a Job. */
export type Contract = ContractRow & { type: "contract"; venue: string | null; skipped: string[]; pauses: (Pause & { id: string })[]; moves: VisitMove[] };
/** Fields a page can write. The Venue is given by name and found or added; a blank title gets the default. */
type JobValues = Omit<typeof t.jobs.$inferInsert, "stage" | "venueId" | "title"> & { venue?: string | null; title?: string | null };
type ContractValues = Omit<typeof t.contracts.$inferInsert, "stage" | "venueId" | "title"> & { venue?: string | null; title?: string | null };
export type DayPlan = typeof t.dayPlans.$inferSelect;
export type Invoice = typeof t.invoices.$inferSelect;
export type Proposal = typeof t.proposals.$inferSelect;
export type Quote = typeof t.quotes.$inferSelect;
export type Consultation = typeof t.consultations.$inferSelect;
export type TimeOffRow = typeof t.timeOff.$inferSelect;

export type InvoiceKind = Invoice["kind"];
export type InvoiceStatus = Invoice["status"];

/** Whose a Quote, Invoice or Consultation is: a Job's or a Contract's. */
export type Owner = { jobId: string } | { contractId: string };

/**
 * The whole book. The business is small, so pages load it in one go and compute from it.
 * Archived Clients, Contracts and Jobs, and everything that belongs to them, are left out
 * (see `withoutArchived`); `archived` lists them for the Archive page to restore.
 */
export async function loadAll() {
  const d = db();
  const [clients, contractRows, jobRows, skipped, pauses, moves, dayPlans, invoices, proposals, quotes, consultations, venues, timeOff] =
    await d.batch([
      d.select().from(t.clients).orderBy(t.clients.name),
      d.select().from(t.contracts),
      d.select().from(t.jobs),
      d.select().from(t.skippedVisits),
      d.select().from(t.contractPauses).orderBy(t.contractPauses.from),
      d.select().from(t.visitMoves),
      d.select().from(t.dayPlans),
      d.select().from(t.invoices).orderBy(desc(t.invoices.createdAt)),
      d.select().from(t.proposals),
      d.select().from(t.quotes).orderBy(t.quotes.createdAt),
      d.select().from(t.consultations).orderBy(t.consultations.date),
      d.select().from(t.venues).orderBy(t.venues.name),
      d.select().from(t.timeOff).orderBy(t.timeOff.from),
    ]);
  const venueOf = (id: string | null) => (id ? (venues.find((v) => v.id === id)?.name ?? null) : null);
  const jobs: Job[] = jobRows.map((j) => ({ ...j, venue: venueOf(j.venueId) }));
  const contracts: Contract[] = contractRows.map((k) => ({
    ...k,
    type: "contract" as const,
    venue: venueOf(k.venueId),
    skipped: skipped.filter((s) => s.contractId === k.id).map((s) => s.date),
    pauses: pauses.filter((p) => p.contractId === k.id).map((p) => ({ id: p.id, from: p.from, to: p.to })),
    moves: moves.filter((m) => m.contractId === k.id).map((m) => ({ from: m.from, to: m.to })),
  }));
  return { ...withoutArchived({ clients, contracts, jobs, invoices, quotes, proposals, dayPlans, consultations }), venues, timeOff };
}
export type Book = Awaited<ReturnType<typeof loadAll>>;

export const revenueOf = (book: Book, owner: Owner) => jobRevenue(book.invoices.filter((i) => owns(owner, i)));

/** Whether a row with jobId/contractId belongs to this owner. */
export const owns = (owner: Owner, row: { jobId: string | null; contractId: string | null }) =>
  "jobId" in owner ? row.jobId === owner.jobId : row.contractId === owner.contractId;

const ownedBy = <T extends { jobId: any; contractId: any }>(table: T, owner: Owner) =>
  "jobId" in owner ? eq(table.jobId, owner.jobId) : eq(table.contractId, owner.contractId);

// Clients

export async function createClient(values: typeof t.clients.$inferInsert) {
  const [row] = await db().insert(t.clients).values(values).returning();
  return row!;
}

export async function updateClient(id: string, values: Partial<typeof t.clients.$inferInsert>) {
  await db().update(t.clients).set(values).where(eq(t.clients.id, id));
}

async function findClient(id: string) {
  const [client] = await db().select().from(t.clients).where(eq(t.clients.id, id));
  if (!client) refuse("That client no longer exists.");
  return client;
}

/** Archives a Client, and with them all their Contracts and Jobs. Refused while any of their Invoices is outstanding. */
export async function archiveClient(id: string, on: IsoDate) {
  const d = db();
  const [jobs, contracts] = await d.batch([
    d.select({ id: t.jobs.id }).from(t.jobs).where(eq(t.jobs.clientId, id)),
    d.select({ id: t.contracts.id }).from(t.contracts).where(eq(t.contracts.clientId, id)),
  ]);
  const jobIds = jobs.map((j) => j.id);
  const contractIds = contracts.map((k) => k.id);
  const owned = [
    ...(jobIds.length ? [inArray(t.invoices.jobId, jobIds)] : []),
    ...(contractIds.length ? [inArray(t.invoices.contractId, contractIds)] : []),
  ];
  const invoices = owned.length ? await d.select({ status: t.invoices.status }).from(t.invoices).where(or(...owned)) : [];
  checkArchive("client", invoices);
  await d.update(t.clients).set({ archivedOn: on }).where(eq(t.clients.id, id));
}

export async function restoreClient(id: string) {
  await db().update(t.clients).set({ archivedOn: null }).where(eq(t.clients.id, id));
}

// Venues

/** The id of the Venue with this name, adding it if it's new. Blank gives null. */
export async function venueIdFor(typed: string | null | undefined): Promise<string | null> {
  const name = venueName(typed ?? "");
  if (!name) return null;
  const key = venueKey(name);
  const d = db();
  await d.insert(t.venues).values({ name, key }).onConflictDoNothing({ target: t.venues.key });
  const [row] = await d.select({ id: t.venues.id }).from(t.venues).where(eq(t.venues.key, key));
  return row!.id;
}

async function withVenueId<T extends { venue?: string | null }>(values: T) {
  const { venue, ...rest } = values;
  return venue === undefined ? rest : { ...rest, venueId: await venueIdFor(venue) };
}

// Jobs

async function findJob(id: string) {
  const [job] = await db().select().from(t.jobs).where(eq(t.jobs.id, id));
  if (!job) refuse("That job no longer exists.");
  return job;
}

/**
 * Add a Job at the first Stage of its Pipeline. A typed value is only taken where the kind
 * allows it, and a Job attached to a Contract must suit it. A blank title gets the default.
 */
export async function createJob(values: JobValues) {
  const type = values.type as JobType;
  const stage = initialStage(type);
  if (values.valuePence != null) checkPriceTyped({ type, stage });
  if (values.contractId) checkContractJob({ type, clientId: values.clientId }, await findContract(values.contractId));
  const title = values.title?.trim() || defaultTitle((await findClient(values.clientId)).name, type);
  const [row] = await db()
    .insert(t.jobs)
    .values({ ...(await withVenueId(values)), title, stage })
    .returning();
  return row!;
}

export async function updateJob(id: string, values: Partial<Omit<JobValues, "type" | "clientId" | "contractId">>) {
  if (values.valuePence !== undefined) checkPriceTyped(await findJob(id));
  const { title, ...rest } = values;
  if (title !== undefined && !title?.trim()) refuse("Give the job a title.");
  await db()
    .update(t.jobs)
    .set({ ...(await withVenueId(rest)), ...(title ? { title: title.trim() } : {}) })
    .where(eq(t.jobs.id, id));
}

export async function setStage(id: string, stage: string, today: IsoDate) {
  const moved = moveStage(await findJob(id), stage, today);
  await db().update(t.jobs).set({ stage: moved.stage }).where(eq(t.jobs.id, id));
}

export async function loseJob(id: string, reason: LostReason, on: string) {
  const lost = markLost(await findJob(id), reason, on);
  await db().update(t.jobs).set({ lostReason: lost.lostReason, lostOn: lost.lostOn }).where(eq(t.jobs.id, id));
}

export async function reopenJob(id: string) {
  const open = reopen(await findJob(id));
  await db().update(t.jobs).set({ lostReason: open.lostReason, lostOn: open.lostOn }).where(eq(t.jobs.id, id));
}

/** Archives a Job, with its Proposal, Quotes and Details. Refused while any of its Invoices is outstanding. */
export async function archiveJob(id: string, on: IsoDate) {
  const d = db();
  checkArchive("job", await d.select({ status: t.invoices.status }).from(t.invoices).where(eq(t.invoices.jobId, id)));
  await d.update(t.jobs).set({ archivedOn: on }).where(eq(t.jobs.id, id));
}

export async function restoreJob(id: string) {
  await db().update(t.jobs).set({ archivedOn: null }).where(eq(t.jobs.id, id));
}

/** The day part of a Job's Details, filled in as information arrives. */
export async function saveDayPlan(jobId: string, values: Omit<typeof t.dayPlans.$inferInsert, "jobId">) {
  await db().insert(t.dayPlans).values({ jobId, ...values }).onConflictDoUpdate({ target: t.dayPlans.jobId, set: values });
}

// Contracts

async function findContract(id: string) {
  const [contract] = await db().select().from(t.contracts).where(eq(t.contracts.id, id));
  if (!contract) refuse("That contract no longer exists.");
  return { ...contract, type: "contract" as const };
}

/** Refuses a Schedule that can't be right, when the write sets one. */
function checkContractSchedule(values: Partial<ContractValues>) {
  if (values.startDate && values.everyDays != null) {
    checkSchedule({ startDate: values.startDate, everyDays: values.everyDays, endDate: values.endDate ?? null });
  }
}

export async function createContract(values: ContractValues) {
  checkContractSchedule(values);
  const title = values.title?.trim() || defaultTitle((await findClient(values.clientId)).name, "contract");
  const [row] = await db()
    .insert(t.contracts)
    .values({ ...(await withVenueId(values)), title, stage: initialStage("contract")! })
    .returning();
  return row!;
}

export async function updateContract(id: string, values: Partial<Omit<ContractValues, "clientId">>) {
  checkContractSchedule(values);
  const { title, ...rest } = values;
  if (title !== undefined && !title?.trim()) refuse("Give the contract a title.");
  await db()
    .update(t.contracts)
    .set({ ...(await withVenueId(rest)), ...(title ? { title: title.trim() } : {}) })
    .where(eq(t.contracts.id, id));
}

/** A Contract's Schedule, with its Pauses and moved Visits, and its skipped Visits. */
async function loadSchedule(contractId: string) {
  const d = db();
  const [[row], skipped, pauses, moves] = await d.batch([
    d.select().from(t.contracts).where(eq(t.contracts.id, contractId)),
    d.select().from(t.skippedVisits).where(eq(t.skippedVisits.contractId, contractId)),
    d.select().from(t.contractPauses).where(eq(t.contractPauses.contractId, contractId)),
    d.select().from(t.visitMoves).where(eq(t.visitMoves.contractId, contractId)),
  ]);
  if (!row) refuse("That contract no longer exists.");
  const schedule: Schedule = {
    startDate: row.startDate,
    everyDays: row.everyDays,
    endDate: row.endDate,
    pauses: pauses.map((p) => ({ from: p.from, to: p.to })),
    moves: moves.map((m) => ({ from: m.from, to: m.to })),
  };
  return { contract: { ...row, type: "contract" as const }, schedule, skipped: skipped.map((s) => s.date) };
}

/** Move a Contract to a Stage. One that Ends gets its end date, so its Visits stop. */
export async function setContractStage(id: string, stage: string, today: IsoDate) {
  const moved = moveStage(await findContract(id), stage, today);
  await db().update(t.contracts).set({ stage: moved.stage!, endDate: moved.endDate }).where(eq(t.contracts.id, id));
}

export async function loseContract(id: string, reason: LostReason, on: string) {
  const lost = markLost(await findContract(id), reason, on);
  await db().update(t.contracts).set({ lostReason: lost.lostReason, lostOn: lost.lostOn }).where(eq(t.contracts.id, id));
}

export async function reopenContract(id: string) {
  const open = reopen(await findContract(id));
  await db().update(t.contracts).set({ lostReason: open.lostReason, lostOn: open.lostOn }).where(eq(t.contracts.id, id));
}

/** Archives a Contract, with its Jobs and Quotes. Refused while any Invoice of it or its Jobs is outstanding. */
export async function archiveContract(id: string, on: IsoDate) {
  const d = db();
  const jobIds = (await d.select({ id: t.jobs.id }).from(t.jobs).where(eq(t.jobs.contractId, id))).map((j) => j.id);
  const owned = jobIds.length ? or(eq(t.invoices.contractId, id), inArray(t.invoices.jobId, jobIds)) : eq(t.invoices.contractId, id);
  checkArchive("contract", await d.select({ status: t.invoices.status }).from(t.invoices).where(owned));
  await d.update(t.contracts).set({ archivedOn: on }).where(eq(t.contracts.id, id));
}

export async function restoreContract(id: string) {
  await db().update(t.contracts).set({ archivedOn: null }).where(eq(t.contracts.id, id));
}

export async function addPause(contractId: string, from: string, to: string | null) {
  if (to && to < from) refuse("A pause must end after it starts.");
  await db().insert(t.contractPauses).values({ contractId, from, to });
}

export async function deletePause(contractId: string, pauseId: string) {
  await db().delete(t.contractPauses).where(and(eq(t.contractPauses.id, pauseId), eq(t.contractPauses.contractId, contractId)));
}

/** Move one Visit to another date, or back to its scheduled date when `to` is null. */
export async function moveVisit(contractId: string, from: string, to: string | null) {
  const { schedule, skipped } = await loadSchedule(contractId);
  checkVisitMove(schedule, skipped, from, to);
  const d = db();
  await d.delete(t.visitMoves).where(and(eq(t.visitMoves.contractId, contractId), eq(t.visitMoves.from, from)));
  if (to && to !== from) await d.insert(t.visitMoves).values({ contractId, from, to });
}

export async function toggleSkippedVisit(contractId: string, date: string) {
  const { schedule, skipped } = await loadSchedule(contractId);
  checkVisitSkip(schedule, skipped, date);
  const d = db();
  const where = and(eq(t.skippedVisits.contractId, contractId), eq(t.skippedVisits.date, date));
  if (skipped.includes(date)) await d.delete(t.skippedVisits).where(where);
  else await d.insert(t.skippedVisits).values({ contractId, date });
}

// Invoices

async function nextInvoiceNumber() {
  const [row] = await db()
    .select({ n: sql<number>`max(cast(substr(${t.invoices.number}, 5) as integer))` })
    .from(t.invoices);
  return `INV-${Math.max(1000, row?.n ?? 1000) + 1}`;
}

const isUniqueClash = (e: unknown) => /UNIQUE constraint failed/i.test(String((e as { cause?: unknown })?.cause ?? "") + String(e));

type InvoiceValues = Omit<typeof t.invoices.$inferInsert, "number" | "status" | "jobId" | "contractId">;

/**
 * Add a draft Invoice to a Job or a Contract, numbered next. The business logic refuses a kind
 * it doesn't take, and Visits no longer ready to invoice (such as a second click).
 */
export async function createInvoice(owner: Owner, values: InvoiceValues, today: IsoDate) {
  if ("jobId" in owner) {
    checkNewInvoice(await findJob(owner.jobId), values, []);
  } else {
    const { contract, schedule, skipped } = await loadSchedule(owner.contractId);
    const invoices = await db().select().from(t.invoices).where(eq(t.invoices.contractId, owner.contractId));
    const ready =
      contract.perVisitPence && billsVisits(contract.stage)
        ? readyToInvoice({ schedule, skipped, perVisitPence: contract.perVisitPence, billing: contract.billing }, invoices, today)
        : [];
    checkNewInvoice(contract, values, ready);
  }
  const ids = "jobId" in owner ? { jobId: owner.jobId, contractId: null } : { jobId: null, contractId: owner.contractId };
  // Two Invoices made at once can take the same number; the second tries once more.
  for (let attempt = 0; ; attempt++) {
    const number = await nextInvoiceNumber();
    try {
      const [row] = await db().insert(t.invoices).values({ ...values, ...ids, number, status: "draft" }).returning();
      return row!;
    } catch (e) {
      if (attempt > 0 || !isUniqueClash(e)) throw e;
    }
  }
}

/** Change an Invoice's status. With an owner, only an Invoice of that Job or Contract can change. */
export async function setInvoiceStatus(id: string, status: InvoiceStatusTarget, on: string, owner?: Owner) {
  const where = owner ? and(eq(t.invoices.id, id), ownedBy(t.invoices, owner)) : eq(t.invoices.id, id);
  const [inv] = await db().select().from(t.invoices).where(where);
  if (!inv) refuse("That invoice no longer exists.");
  await db().update(t.invoices).set(changeInvoiceStatus(inv, status, on)).where(eq(t.invoices.id, inv.id));
}

// Proposals

/**
 * Start a Wedding's Proposal, taking its headline (names, date, venue) from the Job and Client.
 * A Wedding has one Proposal, revised in place, so an existing one is returned instead.
 */
export async function createProposal(jobId: string) {
  const job = await findJob(jobId);
  checkTakesProposal(job);
  const d = db();
  const [existing] = await d.select().from(t.proposals).where(eq(t.proposals.jobId, jobId));
  if (existing) return existing;
  const [client] = await d.select().from(t.clients).where(eq(t.clients.id, job.clientId));
  const [venue] = job.venueId ? await d.select().from(t.venues).where(eq(t.venues.id, job.venueId)) : [];
  // A second click can race the first: the unique index keeps one, and both get it.
  await d
    .insert(t.proposals)
    .values({ jobId, names: client?.name ?? null, date: job.date, venue: venue?.name ?? null })
    .onConflictDoNothing({ target: t.proposals.jobId });
  const [row] = await d.select().from(t.proposals).where(eq(t.proposals.jobId, jobId));
  return row!;
}

/**
 * Save a Proposal. The business logic dates it sent when it first reaches the Client, and the
 * save that accepts it sets the Wedding's value to the Proposal total.
 * Returns whether this save accepted it, and the value set (null when the value was left alone).
 */
export async function updateProposal(
  id: string,
  values: Omit<Partial<typeof t.proposals.$inferInsert>, "sentOn" | "status"> & { status: ProposalStatus },
  today: IsoDate,
): Promise<{ accepted: boolean; valuePence: number | null }> {
  const d = db();
  const [p] = await d.select().from(t.proposals).where(eq(t.proposals.id, id));
  if (!p) refuse("That proposal no longer exists.");
  const merged = { ...p, ...values };
  const { accepted, ...change } = proposalStatusChange(p, values.status, today);
  const valuePence = valueOnSave(p.status, values.status, {
    sections: readSections(merged.sections),
    fees: merged.fees ?? [],
    depositPercent: merged.depositPercent ?? DEFAULT_DEPOSIT_PERCENT,
  });
  await d.batch([
    d.update(t.proposals).set({ ...values, ...change }).where(eq(t.proposals.id, id)),
    ...(valuePence == null ? [] : [d.update(t.jobs).set({ valuePence }).where(eq(t.jobs.id, p.jobId))]),
  ] as [any, ...any[]]);
  return { accepted, valuePence };
}

// Quotes

/** The Job or Contract a Quote is for, read the way the Pipeline rules read it. */
async function findOwner(owner: Owner) {
  return "jobId" in owner ? await findJob(owner.jobId) : await findContract(owner.contractId);
}

/** Start a Quote for a Job or Contract, numbered after the ones it has. */
export async function createQuote(owner: Owner) {
  checkTakesQuote(await findOwner(owner));
  const d = db();
  const [{ n }] = (await d.select({ n: sql<number>`count(*)` }).from(t.quotes).where(ownedBy(t.quotes, owner))) as [{ n: number }];
  const ids = "jobId" in owner ? { jobId: owner.jobId } : { contractId: owner.contractId };
  const [row] = await d.insert(t.quotes).values({ ...ids, title: n ? `Quote ${n + 1}` : "Quote" }).returning();
  return row!;
}

export async function findQuote(id: string) {
  const [quote] = await db().select().from(t.quotes).where(eq(t.quotes.id, id));
  if (!quote) refuse("That quote no longer exists.");
  return quote;
}

const quoteOwner = (q: Quote): Owner => (q.jobId ? { jobId: q.jobId } : { contractId: q.contractId! });

/**
 * Save a Quote. The business logic dates it sent when it first reaches the Client; the save
 * that accepts it sets the price (a Job's value, a Contract's price per Visit) to its total, and
 * marks any Quote accepted before it Replaced. Returns the price set, or null when it was left alone.
 */
export async function updateQuote(
  id: string,
  values: { title: string; lines: QuoteLine[]; notes: string | null; status: QuoteChoice },
  today: IsoDate,
): Promise<{ accepted: boolean; pricePence: number | null }> {
  const d = db();
  const quote = await findQuote(id);
  const owner = quoteOwner(quote);
  const siblings = await d.select({ id: t.quotes.id, status: t.quotes.status }).from(t.quotes).where(ownedBy(t.quotes, owner));
  const { accepted, replaces, ...change } = quoteStatusChange({ ...quote, lines: values.lines }, values.status, siblings, today);
  const pricePence = accepted ? quoteTotal(values.lines) : null;
  const price =
    pricePence == null
      ? []
      : "jobId" in owner
        ? [d.update(t.jobs).set({ valuePence: pricePence }).where(eq(t.jobs.id, owner.jobId))]
        : [d.update(t.contracts).set({ perVisitPence: pricePence }).where(eq(t.contracts.id, owner.contractId))];
  await d.batch([
    d.update(t.quotes).set({ ...values, ...change }).where(eq(t.quotes.id, id)),
    ...(replaces.length ? [d.update(t.quotes).set({ status: "replaced" }).where(inArray(t.quotes.id, replaces))] : []),
    ...price,
  ] as [any, ...any[]]);
  return { accepted, pricePence };
}

/** Remove a Quote that doesn't set the price. Returns whose it was. */
export async function deleteQuote(id: string): Promise<Owner> {
  const quote = await findQuote(id);
  checkQuoteRemovable(quote);
  await db().delete(t.quotes).where(eq(t.quotes.id, id));
  return quoteOwner(quote);
}

// Consultations

type ConsultationInput = { mode: ConsultationMode; date: IsoDate | null; time: string; title: string; notes: string | null };

/** Add a Consultation. The business logic checks its date and time, and that its Job or Contract is the Client's own. */
export async function createConsultation(input: ConsultationInput & { clientId: string; jobId?: string | null | undefined; contractId?: string | null | undefined }) {
  const { jobId, contractId, ...rest } = input;
  const job = jobId ? await findJob(jobId) : null;
  const contract = contractId ? await findContract(contractId) : null;
  await db().insert(t.consultations).values(newConsultation({ ...rest, job, contract }));
}

/** Adds a Consultation to a Job or Contract, for its own Client. */
export async function addConsultation(owner: Owner, input: ConsultationInput) {
  const work = await findOwner(owner);
  await createConsultation({ ...input, clientId: work.clientId, ...owner });
}

/** Change a Consultation, keeping who and what it is for. With an owner, only one of that Job or Contract can change. */
export async function updateConsultation(id: string, input: ConsultationInput, owner?: Owner) {
  const d = db();
  const where = owner ? and(eq(t.consultations.id, id), ownedBy(t.consultations, owner)) : eq(t.consultations.id, id);
  const [c] = await d.select().from(t.consultations).where(where);
  if (!c) refuse("That consultation no longer exists.");
  const job = c.jobId ? await findJob(c.jobId) : null;
  const contract = c.contractId ? await findContract(c.contractId) : null;
  await d.update(t.consultations).set(newConsultation({ ...input, clientId: c.clientId, job, contract })).where(eq(t.consultations.id, id));
}

/** Remove a Consultation, given whose it is (a Client, Job or Contract) so a stale page can't remove another's. */
export async function deleteConsultation(id: string, of: { clientId: string } | Owner) {
  const whose =
    "clientId" in of ? eq(t.consultations.clientId, of.clientId) : ownedBy(t.consultations, of);
  await db().delete(t.consultations).where(and(eq(t.consultations.id, id), whose));
}

// Time off

export async function addTimeOff(values: { from: IsoDate; to: IsoDate; note: string | null }) {
  checkTimeOff(values);
  await db().insert(t.timeOff).values(values);
}

export async function deleteTimeOff(id: string) {
  await db().delete(t.timeOff).where(eq(t.timeOff.id, id));
}

// Settings

export async function getSettings(): Promise<Record<string, string>> {
  const rows = await db().select().from(t.settings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export async function saveSettings(values: Record<string, string>) {
  const d = db();
  await d.batch(
    Object.entries(values).map(([key, value]) =>
      d.insert(t.settings).values({ key, value }).onConflictDoUpdate({ target: t.settings.key, set: { value } }),
    ) as [any, ...any[]],
  );
}
