import { sql } from "drizzle-orm";
import type { ProposalFee, ProposalSection, QuoteLine } from "@/core";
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

// An agreement with a Client for recurring Visits, such as a restaurant's fortnightly displays.
// Its Visits are worked out from these terms; only skips, pauses and moves are stored.
export const contracts = sqliteTable(
  "contracts",
  {
    id: id(),
    clientId: text("client_id").notNull().references(() => clients.id),
    title: text("title").notNull(),
    venueId: text("venue_id").references(() => venues.id),
    notes: text("notes"),
    stage: text("stage").notNull(),
    lostReason: text("lost_reason", { enum: ["budget", "date_taken", "went_elsewhere", "no_reply", "other"] }),
    lostOn: text("lost_on"),
    startDate: text("start_date").notNull(),
    endDate: text("end_date"),
    everyDays: integer("every_days").notNull(),
    // Typed, or set by the accepted Quote.
    perVisitPence: integer("per_visit_pence"),
    billing: text("billing", { enum: ["monthly", "per_visit"] }).notNull().default("monthly"),
    // Set when the Contract is archived: it, its Jobs, Quotes and Invoices are left out of every list and total.
    archivedOn: text("archived_on"),
    createdAt: createdAt(),
  },
  (t) => [index("contracts_client_idx").on(t.clientId)],
);

// One dated piece of work for a Client: a Wedding, an Event or a One-off order. A Job can be
// attached to a Contract, such as a Christmas display quoted on top of the usual Visits.
export const jobs = sqliteTable(
  "jobs",
  {
    id: id(),
    clientId: text("client_id").notNull().references(() => clients.id),
    contractId: text("contract_id").references(() => contracts.id),
    type: text("type", { enum: ["wedding", "event", "order"] }).notNull(),
    title: text("title").notNull(),
    venueId: text("venue_id").references(() => venues.id),
    // What the Client said they want to spend, in pence. Compared with the Proposal by Insights.
    budgetPence: integer("budget_pence"),
    // Free notes from the enquiry on.
    notes: text("notes"),
    // Null for job types without a pipeline (one-off orders). A Lost Job keeps the Stage it was lost at.
    stage: text("stage"),
    lostReason: text("lost_reason", { enum: ["budget", "date_taken", "went_elsewhere", "no_reply", "other"] }),
    lostOn: text("lost_on"),
    date: text("date"),
    // Set by the accepted Proposal or Quote; typed by hand only for One-off orders.
    valuePence: integer("value_pence"),
    // Set when the Job is archived: it and its Proposal, Quotes, Invoices and Details are left out of every list and total.
    archivedOn: text("archived_on"),
    createdAt: createdAt(),
  },
  (t) => [index("jobs_client_idx").on(t.clientId), index("jobs_type_idx").on(t.type), index("jobs_contract_idx").on(t.contractId)],
);

export const skippedVisits = sqliteTable(
  "skipped_visits",
  {
    contractId: text("contract_id").notNull().references(() => contracts.id, { onDelete: "cascade" }),
    date: text("date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.contractId, t.date] })],
);

// A Contract Visit moved off its scheduled date. It is still invoiced, in the month it moved to.
export const visitMoves = sqliteTable(
  "visit_moves",
  {
    contractId: text("contract_id").notNull().references(() => contracts.id, { onDelete: "cascade" }),
    from: text("from_date").notNull(),
    to: text("to_date").notNull(),
  },
  (t) => [primaryKey({ columns: [t.contractId, t.from] })],
);

// The day part of a Wedding's or Event's Details: one per Job, filled in as information arrives.
// One time, delivery and arrival (HH:MM): collection is always the next day. The rest is free text, as every day differs.
export const dayPlans = sqliteTable("day_plans", {
  jobId: text("job_id").primaryKey().references(() => jobs.id, { onDelete: "cascade" }),
  deliveryTime: text("delivery_time"),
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
    contractId: text("contract_id").notNull().references(() => contracts.id, { onDelete: "cascade" }),
    from: text("from_date").notNull(),
    to: text("to_date"),
  },
  (t) => [index("contract_pauses_contract_idx").on(t.contractId)],
);

export const invoices = sqliteTable(
  "invoices",
  {
    id: id(),
    number: text("number").notNull().unique(),
    // An Invoice is for a Job or for a Contract's Visits: exactly one of these is set.
    jobId: text("job_id").references(() => jobs.id),
    contractId: text("contract_id").references(() => contracts.id),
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
  (t) => [index("invoices_job_idx").on(t.jobId), index("invoices_contract_idx").on(t.contractId), index("invoices_status_idx").on(t.status)],
);

// A Wedding's Proposal, revised in place: the unique index stops a double click making two.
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

// A priced offer for a Job or a Contract (exactly one is set). Several can be made over time;
// the accepted one sets the price, and accepting another marks it replaced.
export const quotes = sqliteTable(
  "quotes",
  {
    id: id(),
    jobId: text("job_id").references(() => jobs.id),
    contractId: text("contract_id").references(() => contracts.id),
    title: text("title").notNull(),
    lines: text("lines", { mode: "json" }).$type<QuoteLine[]>().notNull().default([]),
    status: text("status", { enum: ["draft", "sent", "accepted", "declined", "replaced"] }).notNull().default("draft"),
    sentOn: text("sent_on"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("quotes_job_idx").on(t.jobId), index("quotes_contract_idx").on(t.contractId)],
);

export const consultations = sqliteTable("consultations", {
  id: id(),
  clientId: text("client_id").notNull().references(() => clients.id),
  // The Job or Contract it was about, if any.
  jobId: text("job_id").references(() => jobs.id),
  contractId: text("contract_id").references(() => contracts.id),
  mode: text("mode", { enum: ["in_person", "video"] }).notNull().default("video"),
  // Always set for new Consultations; older ones held over email had none and were removed.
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

// Days the Florist has blocked out, such as a holiday. Shown on the calendar for planning;
// work can still be booked on them (a freelancer may cover it).
export const timeOff = sqliteTable("time_off", {
  id: id(),
  from: text("from_date").notNull(),
  to: text("to_date").notNull(),
  note: text("note"),
  createdAt: createdAt(),
});
