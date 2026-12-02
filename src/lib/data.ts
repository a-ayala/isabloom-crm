import { and, desc, eq, sql } from "drizzle-orm";
import { initialStage, jobRevenue, moveStage, type JobType } from "@/core";
import * as t from "@/db/schema";
import { db } from "./db";

export type Client = typeof t.clients.$inferSelect;
export type JobRow = typeof t.jobs.$inferSelect;
export type Job = JobRow & { skipped: string[] };
export type Invoice = typeof t.invoices.$inferSelect;
export type Proposal = typeof t.proposals.$inferSelect;
export type Consultation = typeof t.consultations.$inferSelect;

export type InvoiceKind = Invoice["kind"];
export type InvoiceStatus = Invoice["status"];

/** The whole book. The business is small, so pages load it in one go and compute from it. */
export async function loadAll() {
  const d = db();
  const [clients, jobs, skipped, invoices, proposals, consultations] = await d.batch([
    d.select().from(t.clients).orderBy(t.clients.name),
    d.select().from(t.jobs),
    d.select().from(t.skippedVisits),
    d.select().from(t.invoices).orderBy(desc(t.invoices.createdAt)),
    d.select().from(t.proposals),
    d.select().from(t.consultations).orderBy(t.consultations.date),
  ]);
  const withSkipped: Job[] = jobs.map((j) => ({
    ...j,
    skipped: skipped.filter((s) => s.jobId === j.id).map((s) => s.date),
  }));
  return { clients, jobs: withSkipped, invoices, proposals, consultations };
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

// Jobs

export async function createJob(values: Omit<typeof t.jobs.$inferInsert, "stage">) {
  const stage = initialStage(values.type as JobType);
  const [row] = await db().insert(t.jobs).values({ ...values, stage }).returning();
  return row!;
}

export async function updateJob(id: string, values: Partial<Omit<typeof t.jobs.$inferInsert, "stage" | "type">>) {
  await db().update(t.jobs).set(values).where(eq(t.jobs.id, id));
}

export async function setStage(id: string, stage: string) {
  const [job] = await db().select().from(t.jobs).where(eq(t.jobs.id, id));
  if (!job) throw new Error("Job not found.");
  const moved = moveStage({ type: job.type, stage: job.stage }, stage);
  await db().update(t.jobs).set({ stage: moved.stage }).where(eq(t.jobs.id, id));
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

const NEXT: Record<InvoiceStatus, InvoiceStatus[]> = {
  draft: ["sent", "void"],
  sent: ["paid", "void"],
  paid: [],
  void: [],
};

export async function setInvoiceStatus(id: string, status: InvoiceStatus, on: string) {
  const [inv] = await db().select().from(t.invoices).where(eq(t.invoices.id, id));
  if (!inv) throw new Error("Invoice not found.");
  if (!NEXT[inv.status].includes(status)) throw new Error(`A ${inv.status} invoice can't be marked ${status}.`);
  const patch: Partial<Invoice> = { status };
  if (status === "sent") patch.issuedOn = inv.issuedOn ?? on;
  if (status === "paid") patch.paidAt = on;
  await db().update(t.invoices).set(patch).where(eq(t.invoices.id, id));
}

// Proposals

export async function createProposal(jobId: string) {
  const [row] = await db().insert(t.proposals).values({ jobId }).returning();
  return row!;
}

export async function updateProposal(id: string, values: Partial<typeof t.proposals.$inferInsert>) {
  await db().update(t.proposals).set(values).where(eq(t.proposals.id, id));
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
