import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  billsVisits,
  changeInvoiceStatus,
  checkArchive,
  checkNewInvoice,
  checkSchedule,
  checkTakesProposal,
  checkVisitMove,
  checkVisitSkip,
  initialStage,
  jobRevenue,
  markLost,
  moveStage,
  newConsultation,
  proposalStatusChange,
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
  type Schedule,
  type VisitMove,
} from "@/core";
import * as t from "@/db/schema";
import { db } from "./db";

export type Client = typeof t.clients.$inferSelect;
export type JobRow = typeof t.jobs.$inferSelect;
export type Venue = typeof t.venues.$inferSelect;
/** A Job as pages see it: its Venue's name in place of the id, and its Contract schedule changes. */
export type Job = JobRow & { venue: string | null; skipped: string[]; pauses: (Pause & { id: string })[]; moves: VisitMove[] };
/** Job fields a page can write. The Venue is given by name and found or added. */
type JobValues = Omit<typeof t.jobs.$inferInsert, "stage" | "venueId"> & { venue?: string | null };
export type DayPlan = typeof t.dayPlans.$inferSelect;
export type Invoice = typeof t.invoices.$inferSelect;
export type Proposal = typeof t.proposals.$inferSelect;
export type Consultation = typeof t.consultations.$inferSelect;

export type InvoiceKind = Invoice["kind"];
export type InvoiceStatus = Invoice["status"];

/**
 * The whole book. The business is small, so pages load it in one go and compute from it.
 * Archived Clients and Jobs, and everything that belongs to them, are left out (see
 * `withoutArchived`); `archived` lists them for Settings to restore.
 */
export async function loadAll() {
  const d = db();
  const [clients, jobs, skipped, pauses, moves, dayPlans, invoices, proposals, consultations, venues] = await d.batch([
    d.select().from(t.clients).orderBy(t.clients.name),
    d.select().from(t.jobs),
    d.select().from(t.skippedVisits),
    d.select().from(t.contractPauses).orderBy(t.contractPauses.from),
    d.select().from(t.visitMoves),
    d.select().from(t.dayPlans),
    d.select().from(t.invoices).orderBy(desc(t.invoices.createdAt)),
    d.select().from(t.proposals),
    d.select().from(t.consultations).orderBy(t.consultations.date),
    d.select().from(t.venues).orderBy(t.venues.name),
  ]);
  const venueById = new Map(venues.map((v) => [v.id, v.name]));
  const withSkipped: Job[] = jobs.map((j) => ({
    ...j,
    venue: j.venueId ? (venueById.get(j.venueId) ?? null) : null,
    skipped: skipped.filter((s) => s.jobId === j.id).map((s) => s.date),
    pauses: pauses.filter((p) => p.jobId === j.id).map((p) => ({ id: p.id, from: p.from, to: p.to })),
    moves: moves.filter((m) => m.jobId === j.id).map((m) => ({ from: m.from, to: m.to })),
  }));
  return { ...withoutArchived({ clients, jobs: withSkipped, dayPlans, invoices, proposals, consultations }), venues };
}
export type Book = Awaited<ReturnType<typeof loadAll>>;

export const revenueOf = (book: Book, jobId: string) =>
  jobRevenue(book.invoices.filter((i) => i.jobId === jobId));

// Clients

export async function createClient(values: typeof t.clients.$inferInsert) {
  const [row] = await db().insert(t.clients).values(values).returning();
  return row!;
}

export async function updateClient(id: string, values: Partial<typeof t.clients.$inferInsert>) {
  await db().update(t.clients).set(values).where(eq(t.clients.id, id));
}

/** Archives a Client, and with them all their Jobs. Refused while any of their Invoices counts. */
export async function archiveClient(id: string, on: IsoDate) {
  const d = db();
  const jobIds = (await d.select({ id: t.jobs.id }).from(t.jobs).where(eq(t.jobs.clientId, id))).map((j) => j.id);
  const invoices = jobIds.length ? await d.select({ status: t.invoices.status }).from(t.invoices).where(inArray(t.invoices.jobId, jobIds)) : [];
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

/** Refuses a Contract Schedule that can't be right, when the write sets one. */
function checkContractFields(values: Partial<JobValues>) {
  if (values.startDate && values.everyDays != null) {
    checkSchedule({ startDate: values.startDate, everyDays: values.everyDays, endDate: values.endDate ?? null });
  }
}

export async function createJob(values: JobValues) {
  checkContractFields(values);
  const stage = initialStage(values.type as JobType);
  const [row] = await db().insert(t.jobs).values({ ...(await withVenueId(values)), stage }).returning();
  return row!;
}

export async function updateJob(id: string, values: Partial<Omit<JobValues, "type">>) {
  checkContractFields(values);
  await db().update(t.jobs).set(await withVenueId(values)).where(eq(t.jobs.id, id));
}

async function findJob(id: string) {
  const [job] = await db().select().from(t.jobs).where(eq(t.jobs.id, id));
  if (!job) refuse("That job no longer exists.");
  return job;
}

/** A Contract's Schedule, with its Pauses and moved Visits, and its skipped Visits. Null for a Job without one. */
async function loadSchedule(jobId: string) {
  const d = db();
  const [[job], skipped, pauses, moves] = await d.batch([
    d.select().from(t.jobs).where(eq(t.jobs.id, jobId)),
    d.select().from(t.skippedVisits).where(eq(t.skippedVisits.jobId, jobId)),
    d.select().from(t.contractPauses).where(eq(t.contractPauses.jobId, jobId)),
    d.select().from(t.visitMoves).where(eq(t.visitMoves.jobId, jobId)),
  ]);
  if (!job) refuse("That job no longer exists.");
  const schedule: Schedule | null =
    job.startDate && job.everyDays
      ? { startDate: job.startDate, everyDays: job.everyDays, endDate: job.endDate, pauses: pauses.map((p) => ({ from: p.from, to: p.to })), moves: moves.map((m) => ({ from: m.from, to: m.to })) }
      : null;
  return { job, schedule, skipped: skipped.map((s) => s.date) };
}

/** Move a Job to a Stage. A Contract that Ends gets its end date, so its Visits stop. */
export async function setStage(id: string, stage: string, today: IsoDate) {
  const moved = moveStage(await findJob(id), stage, today);
  await db().update(t.jobs).set({ stage: moved.stage, endDate: moved.endDate }).where(eq(t.jobs.id, id));
}

export async function loseJob(id: string, reason: LostReason, on: string) {
  const lost = markLost(await findJob(id), reason, on);
  await db().update(t.jobs).set({ lostReason: lost.lostReason, lostOn: lost.lostOn }).where(eq(t.jobs.id, id));
}

/** Archives a Job, with its Proposal, Invoices and plans. Refused while any of its Invoices counts. */
export async function archiveJob(id: string, on: IsoDate) {
  const d = db();
  checkArchive("job", await d.select({ status: t.invoices.status }).from(t.invoices).where(eq(t.invoices.jobId, id)));
  await d.update(t.jobs).set({ archivedOn: on }).where(eq(t.jobs.id, id));
}

export async function restoreJob(id: string) {
  await db().update(t.jobs).set({ archivedOn: null }).where(eq(t.jobs.id, id));
}

export async function reopenJob(id: string) {
  const open = reopen(await findJob(id));
  await db().update(t.jobs).set({ lostReason: open.lostReason, lostOn: open.lostOn }).where(eq(t.jobs.id, id));
}

export async function addPause(jobId: string, from: string, to: string | null) {
  if (to && to < from) refuse("A pause must end after it starts.");
  await db().insert(t.contractPauses).values({ jobId, from, to });
}

/** Move one Contract Visit to another date, or back to its scheduled date when `to` is null. */
export async function moveVisit(jobId: string, from: string, to: string | null) {
  const { schedule, skipped } = await loadSchedule(jobId);
  if (!schedule) refuse("This job has no schedule.");
  checkVisitMove(schedule, skipped, from, to);
  const d = db();
  await d.delete(t.visitMoves).where(and(eq(t.visitMoves.jobId, jobId), eq(t.visitMoves.from, from)));
  if (to && to !== from) await d.insert(t.visitMoves).values({ jobId, from, to });
}

export async function saveDayPlan(jobId: string, values: Omit<typeof t.dayPlans.$inferInsert, "jobId">) {
  await db().insert(t.dayPlans).values({ jobId, ...values }).onConflictDoUpdate({ target: t.dayPlans.jobId, set: values });
}

export async function deletePause(jobId: string, pauseId: string) {
  await db().delete(t.contractPauses).where(and(eq(t.contractPauses.id, pauseId), eq(t.contractPauses.jobId, jobId)));
}

export async function toggleSkippedVisit(jobId: string, date: string) {
  const { schedule, skipped } = await loadSchedule(jobId);
  if (!schedule) refuse("This job has no schedule.");
  checkVisitSkip(schedule, skipped, date);
  const d = db();
  const existing = await d
    .select()
    .from(t.skippedVisits)
    .where(and(eq(t.skippedVisits.jobId, jobId), eq(t.skippedVisits.date, date)));
  if (existing.length) {
    await d.delete(t.skippedVisits).where(and(eq(t.skippedVisits.jobId, jobId), eq(t.skippedVisits.date, date)));
  } else {
    await d.insert(t.skippedVisits).values({ jobId, date });
  }
}

// Invoices

async function nextInvoiceNumber() {
  const [row] = await db()
    .select({ n: sql<number>`max(cast(substr(${t.invoices.number}, 5) as integer))` })
    .from(t.invoices);
  return `INV-${Math.max(1000, row?.n ?? 1000) + 1}`;
}

const isUniqueClash = (e: unknown) => /UNIQUE constraint failed/i.test(String((e as { cause?: unknown })?.cause ?? "") + String(e));

/**
 * Add a draft Invoice to a Job, numbered next. The business logic refuses a kind the Job
 * doesn't take, and Contract Visits no longer ready to invoice (such as a second click).
 */
export async function createInvoice(values: Omit<typeof t.invoices.$inferInsert, "number" | "status">, today: IsoDate) {
  const { job, schedule, skipped } = await loadSchedule(values.jobId);
  const invoices = await db().select().from(t.invoices).where(eq(t.invoices.jobId, values.jobId));
  const ready =
    schedule && job.perVisitPence && job.billing && billsVisits(job.stage)
      ? readyToInvoice({ schedule, skipped, perVisitPence: job.perVisitPence, billing: job.billing }, invoices, today)
      : [];
  checkNewInvoice(job, values, ready);
  // Two Invoices made at once can take the same number; the second tries once more.
  for (let attempt = 0; ; attempt++) {
    const number = await nextInvoiceNumber();
    try {
      const [row] = await db().insert(t.invoices).values({ ...values, number, status: "draft" }).returning();
      return row!;
    } catch (e) {
      if (attempt > 0 || !isUniqueClash(e)) throw e;
    }
  }
}

/** Change an Invoice's status. With a jobId, only an Invoice of that Job can change. */
export async function setInvoiceStatus(id: string, status: InvoiceStatusTarget, on: string, jobId?: string) {
  const where = jobId ? and(eq(t.invoices.id, id), eq(t.invoices.jobId, jobId)) : eq(t.invoices.id, id);
  const [inv] = await db().select().from(t.invoices).where(where);
  if (!inv) refuse("That invoice no longer exists.");
  await db().update(t.invoices).set(changeInvoiceStatus(inv, status, on)).where(eq(t.invoices.id, inv.id));
}

// Proposals

/**
 * Start the Job's Proposal, taking its headline (names, date, venue) from the Job and Client.
 * A Job has one Proposal, revised in place, so an existing one is returned instead.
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
 * save that accepts it sets its Job's value to the Proposal total, as a rough guide.
 * Returns whether this save accepted it, and the value set (null when the Job's value was left alone).
 */
export async function updateProposal(
  id: string,
  values: Omit<Partial<typeof t.proposals.$inferInsert>, "sentOn" | "status"> & { status: ProposalStatus },
  today: IsoDate,
): Promise<{ accepted: boolean; valuePence: number | null }> {
  const d = db();
  const [p] = await d.select().from(t.proposals).where(eq(t.proposals.id, id));
  if (!p) refuse("That proposal no longer exists.");
  const job = await findJob(p.jobId);
  const merged = { ...p, ...values };
  const { accepted, ...change } = proposalStatusChange(p, values.status, today);
  const save = { ...values, ...change };
  const valuePence = valueOnSave(p.status, values.status, job.type, {
    sections: readSections(merged.sections),
    fees: merged.fees ?? [],
    depositPercent: merged.depositPercent ?? DEFAULT_DEPOSIT_PERCENT,
  });
  await d.batch([
    d.update(t.proposals).set(save).where(eq(t.proposals.id, id)),
    ...(valuePence == null ? [] : [d.update(t.jobs).set({ valuePence }).where(eq(t.jobs.id, p.jobId))]),
  ] as [any, ...any[]]);
  return { accepted, valuePence };
}

// Consultations

/** Add a Consultation. The business logic checks its date and time, and that its Job is the Client's own. */
export async function createConsultation(input: {
  clientId: string;
  jobId: string | null;
  mode: ConsultationMode;
  date: IsoDate | null;
  time: string;
  title: string;
  notes: string | null;
}) {
  const { jobId, ...rest } = input;
  const job = jobId ? await findJob(jobId) : null;
  await db().insert(t.consultations).values(newConsultation({ ...rest, job }));
}

/** Adds a Consultation to a Job, for the Job's own Client. */
export async function addJobConsultation(jobId: string, input: Omit<Parameters<typeof createConsultation>[0], "clientId" | "jobId">) {
  const job = await findJob(jobId);
  await db().insert(t.consultations).values(newConsultation({ ...input, clientId: job.clientId, job }));
}

/** Remove one of a Client's Consultations. */
export async function deleteConsultation(clientId: string, id: string) {
  await db().delete(t.consultations).where(and(eq(t.consultations.id, id), eq(t.consultations.clientId, clientId)));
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
