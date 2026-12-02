import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, primaryKey, index } from "drizzle-orm/sqlite-core";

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
  createdAt: createdAt(),
});

export const jobs = sqliteTable(
  "jobs",
  {
    id: id(),
    clientId: text("client_id").notNull().references(() => clients.id),
    type: text("type", { enum: ["wedding", "contract", "event", "order"] }).notNull(),
    title: text("title").notNull(),
    venue: text("venue"),
    // Null for job types without a pipeline (events, one-off orders).
    stage: text("stage"),
    // Weddings, events and one-off orders.
    date: text("date"),
    valuePence: integer("value_pence"),
    // Contracts.
    startDate: text("start_date"),
    endDate: text("end_date"),
    everyDays: integer("every_days"),
    perVisitPence: integer("per_visit_pence"),
    billing: text("billing", { enum: ["monthly", "per_visit"] }),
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

export const proposals = sqliteTable("proposals", {
  id: id(),
  jobId: text("job_id").notNull().references(() => jobs.id),
  status: text("status", { enum: ["draft", "generated", "sent", "accepted", "declined"] }).notNull().default("draft"),
  sentOn: text("sent_on"),
  canvaUrl: text("canva_url"),
  // The fixed proposal structure: palette, ceremony, reception, personal flowers, notes.
  sections: text("sections", { mode: "json" }).$type<Record<string, string>>().notNull().default({}),
  createdAt: createdAt(),
});

export const consultations = sqliteTable("consultations", {
  id: id(),
  clientId: text("client_id").notNull().references(() => clients.id),
  jobId: text("job_id").references(() => jobs.id),
  date: text("date").notNull(),
  time: text("time"),
  title: text("title").notNull(),
  notes: text("notes"),
  createdAt: createdAt(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
