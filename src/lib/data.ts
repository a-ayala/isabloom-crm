import { and, desc, eq, sql } from "drizzle-orm";
import { venueKey, venueName, acceptedValue, changeInvoiceStatus, initialStage, isScheduled, jobRevenue, markLost, moveStage, readSections, reopen, type JobType, type LostReason, type Pause, type VisitMove } from "@/core";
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

/** The whole book. The business is small, so pages load it in one go and compute from it. */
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
  return { clients, jobs: withSkipped, dayPlans, invoices, proposals, consultations, venues };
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

export async function createJob(values: JobValues) {
  const stage = initialStage(values.type as JobType);
  const [row] = await db().insert(t.jobs).values({ ...(await withVenueId(values)), stage }).returning();
  return row!;
}

export async function updateJob(id: string, values: Partial<Omit<JobValues, "type">>) {
  await db().update(t.jobs).set(await withVenueId(values)).where(eq(t.jobs.id, id));
}

async function findJob(id: string) {
  const [job] = await db().select().from(t.jobs).where(eq(t.jobs.id, id));
  if (!job) throw new Error("Job not found.");
  return job;
}

export async function setStage(id: string, stage: string) {
  const moved = moveStage(await findJob(id), stage);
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

export async function addPause(jobId: string, from: string, to: string | null) {
  if (to && to < from) throw new Error("A pause must end after it starts.");
  await db().insert(t.contractPauses).values({ jobId, from, to });
}

/** Move one Contract Visit to another date, or back to its scheduled date when `to` is null. */
export async function moveVisit(jobId: string, from: string, to: string | null) {
  const job = await findJob(jobId);
  if (!job.startDate || !job.everyDays) throw new Error("This job has no schedule.");
  if (!isScheduled({ startDate: job.startDate, everyDays: job.everyDays, endDate: job.endDate }, from)) throw new Error("That isn't a scheduled visit.");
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

export async function createInvoice(values: Omit<typeof t.invoices.$inferInsert, "number" | "status">) {
  const number = await nextInvoiceNumber();
  const [row] = await db().insert(t.invoices).values({ ...values, number, status: "draft" }).returning();
  return row!;
}

export async function setInvoiceStatus(id: string, status: InvoiceStatus, on: string) {
  const [inv] = await db().select().from(t.invoices).where(eq(t.invoices.id, id));
  if (!inv) throw new Error("Invoice not found.");
  await db().update(t.invoices).set(changeInvoiceStatus(inv, status, on)).where(eq(t.invoices.id, id));
}

// Proposals

/**
 * Start the Job's Proposal, taking its headline (names, date, venue) from the Job and Client.
 * A Job has one Proposal, revised in place, so an existing one is returned instead.
 */
export async function createProposal(jobId: string) {
  const [existing] = await db().select().from(t.proposals).where(eq(t.proposals.jobId, jobId));
  if (existing) return existing;
  const job = await findJob(jobId);
  const [client] = await db().select().from(t.clients).where(eq(t.clients.id, job.clientId));
  const [venue] = job.venueId ? await db().select().from(t.venues).where(eq(t.venues.id, job.venueId)) : [];
  const [row] = await db()
    .insert(t.proposals)
    .values({ jobId, names: client?.name ?? null, date: job.date, venue: venue?.name ?? null })
    .returning();
  return row!;
}

/** Save a Proposal. Accepting one sets its Job's value to the Proposal total, as a rough guide. */
export async function updateProposal(id: string, values: Partial<typeof t.proposals.$inferInsert>) {
  const d = db();
  if (values.status === "accepted") {
    const [p] = await d.select().from(t.proposals).where(eq(t.proposals.id, id));
    if (!p) throw new Error("Proposal not found.");
    const merged = { ...p, ...values };
    const valuePence = acceptedValue({
      sections: readSections(merged.sections),
      fees: merged.fees ?? [],
      depositPercent: merged.depositPercent ?? 10,
    });
    const job = await findJob(p.jobId);
    // A Contract's price lives on its Schedule, so only other Jobs take the total as their value.
    await d.batch([
      d.update(t.proposals).set(values).where(eq(t.proposals.id, id)),
      ...(job.type === "contract" || valuePence === 0 ? [] : [d.update(t.jobs).set({ valuePence }).where(eq(t.jobs.id, p.jobId))]),
    ] as [any, ...any[]]);
    return;
  }
  await d.update(t.proposals).set(values).where(eq(t.proposals.id, id));
}

// Consultations

export async function createConsultation(values: typeof t.consultations.$inferInsert) {
  await db().insert(t.consultations).values(values);
}

export async function deleteConsultation(id: string) {
  await db().delete(t.consultations).where(eq(t.consultations.id, id));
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
