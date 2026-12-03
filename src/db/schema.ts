import { sql } from "drizzle-orm";
import type { ProposalFee, ProposalSection } from "@/core";
import { integer, sqliteTable, text, primaryKey, index, uniqueIndex } from "drizzle-orm/sqlite-core";

// Money is stored as whole pence. Dates are ISO strings: YYYY-MM-DD for calendar dates,
// full ISO timestamps for moments.

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
const createdAt = () => text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);

export const clients = sqliteTable("clients", {
  id: id(),
  name: text("name").notNull(),
  kind: text("kind", { enum: ["individual", "couple", "business"] }).notNull(),
  email: text("email"),
  phone: text("phone"),
  notes: text("notes"),
  // Set when the Client is archived: they and all their Jobs are left out of every list and total.
  archivedOn: text("archived_on"),
  createdAt: createdAt(),
});

// A Venue or site the Florist works at. Typed once, then offered as the Florist types it again.
export const venues = sqliteTable(
  "venues",
  {
    id: id(),
    name: text("name").notNull(),
    // The name folded for matching (venueKey in core), so "kew gardens " finds "Kew Gardens".
    key: text("key").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("venues_key_idx").on(t.key)],
);

export const jobs = sqliteTable(
  "jobs",
  {
    id: id(),
    clientId: text("client_id").notNull().references(() => clients.id),
    type: text("type", { enum: ["wedding", "contract", "event", "order"] }).notNull(),
    title: text("title").notNull(),
    venueId: text("venue_id").references(() => venues.id),
    // What the Client said they want to spend, in pence. Compared with the Proposal by Insights.
    budgetPence: integer("budget_pence"),
    // Free notes about the Job, such as when to arrive.
    notes: text("notes"),
    // Null for job types without a pipeline (one-off orders). A Lost Job keeps the Stage it was lost at.
    stage: text("stage"),
    lostReason: text("lost_reason", { enum: ["budget", "date_taken", "went_elsewhere", "no_reply", "other"] }),
    lostOn: text("lost_on"),
    // Weddings, events and one-off orders.
    date: text("date"),
    valuePence: integer("value_pence"),
    // Contracts.
    startDate: text("start_date"),
    endDate: text("end_date"),
    everyDays: integer("every_days"),
    perVisitPence: integer("per_visit_pence"),
    billing: text("billing", { enum: ["monthly", "per_visit"] }),
    // Set when the Job is archived: it and its Proposal, Invoices and plans are left out of every list and total.
    archivedOn: text("archived_on"),
    createdAt: createdAt(),
  },
  (t) => [index("jobs_client_idx").on(t.clientId), index("jobs_type_idx").on(t.type)],
);

export const skippedVisits = sqliteTable(
  "skipped_visits",
  {
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.date] })],
);

// A Contract Visit moved off its scheduled date. It is still invoiced, in the month it moved to.
export const visitMoves = sqliteTable(
  "visit_moves",
  {
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    from: text("from_date").notNull(),
    to: text("to_date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.from] })],
);

// The plan for a Wedding or Event day. One per Job. Times are HH:MM; the rest is free text, as every day differs.
export const dayPlans = sqliteTable("day_plans", {
  jobId: text("job_id").primaryKey().references(() => jobs.id, { onDelete: "cascade" }),
  deliveryTime: text("delivery_time"),
  setupTime: text("setup_time"),
  setupUntil: text("setup_until"),
  breakdownTime: text("breakdown_time"),
  onSiteContact: text("on_site_contact"),
  access: text("access"),
  hireItems: text("hire_items"),
  freelancers: text("freelancers"),
  notes: text("notes"),
});

// A Contract on hold. No end date means paused until further notice.
export const contractPauses = sqliteTable(
  "contract_pauses",
  {
    id: id(),
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    from: text("from_date").notNull(),
    to: text("to_date"),
  },
  (t) => [index("contract_pauses_job_idx").on(t.jobId)],
);

export const invoices = sqliteTable(
  "invoices",
  {
    id: id(),
    number: text("number").notNull().unique(),
    jobId: text("job_id").notNull().references(() => jobs.id),
    kind: text("kind", { enum: ["deposit", "final", "monthly", "visit", "one_off"] }).notNull(),
    description: text("description").notNull(),
    amountPence: integer("amount_pence").notNull(),
    status: text("status", { enum: ["draft", "sent", "paid", "void"] }).notNull().default("draft"),
    issuedOn: text("issued_on"),
    dueOn: text("due_on"),
    paidAt: text("paid_at"),
    // Contract billing: the month (YYYY-MM) or the visit date this invoice covers.
    period: text("period"),
    visitDate: text("visit_date"),
    stripeInvoiceId: text("stripe_invoice_id"),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_job_idx").on(t.jobId), index("invoices_status_idx").on(t.status)],
);

// A Job has one Proposal, revised in place: the unique index stops a double click making two.
export const proposals = sqliteTable(
  "proposals",
  {
    id: id(),
    jobId: text("job_id").notNull().references(() => jobs.id),
    status: text("status", { enum: ["draft", "generated", "sent", "accepted", "declined"] }).notNull().default("draft"),
    sentOn: text("sent_on"),
    canvaUrl: text("canva_url"),
    // Headline, captured from the Job when the Proposal is started.
    names: text("names"),
    date: text("date"),
    venue: text("venue"),
    // Custom sections, each with optional priced options. Rows from the first version hold
    // fixed text sections ({ palette: "…" }); read them with readSections().
    sections: text("sections", { mode: "json" }).$type<ProposalSection[] | Record<string, string>>().notNull().default([]),
    fees: text("fees", { mode: "json" }).$type<ProposalFee[]>().notNull().default([]),
    depositPercent: integer("deposit_percent").notNull().default(10),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("proposals_job_idx").on(t.jobId)],
);

export const consultations = sqliteTable("consultations", {
  id: id(),
  clientId: text("client_id").notNull().references(() => clients.id),
  jobId: text("job_id").references(() => jobs.id),
  mode: text("mode", { enum: ["in_person", "video", "email"] }).notNull().default("video"),
  // Null for a Consultation held over email.
  date: text("date"),
  time: text("time"),
  title: text("title").notNull(),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// Insights context: facts gathered about Jobs on a schedule, kept as JSON for later analysis.
// It reads the rest of the book but nothing else reads or writes these rows.
export const insightSnapshots = sqliteTable(
  "insight_snapshots",
  {
    id: id(),
    kind: text("kind", { enum: ["booked_wedding"] }).notNull(),
    jobId: text("job_id").notNull().references(() => jobs.id, { onDelete: "cascade" }),
    // The day the facts were gathered (YYYY-MM-DD). One snapshot per Job, kind and day.
    takenOn: text("taken_on").notNull(),
    // Versioned facts, see src/insights. Shape: { version, ...facts }.
    data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("insight_snapshots_job_kind_day_idx").on(t.jobId, t.kind, t.takenOn)],
);
