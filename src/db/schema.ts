import { sql } from "drizzle-orm";
import type { CustomDetail, LostReason, MeetingFormat, MeetingPurpose, PaperKind, ProposalFee, ProposalSection, Source, Stage } from "@/core";
import { integer, sqliteTable, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";

// Money is stored as whole pence. Dates are ISO strings: YYYY-MM-DD for calendar dates,
// full ISO timestamps for moments. Times of day are HH:MM.

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
// A kind's record shares its Paper's id, and goes when the Paper does.
const paperId = () =>
  text("id")
    .primaryKey()
    .references(() => papers.id, { onDelete: "cascade" });
const madeNow = (name: string) => text(name).notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);
const createdAt = () => madeNow("created_at");
const lostReason = () => text("lost_reason").$type<LostReason>();

// The couple a Wedding is for, as one record.
export const clients = sqliteTable("clients", {
  id: id(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  // Who is paying, when it isn't the couple, such as "Bride's parents".
  payer: text("payer"),
  notes: text("notes"),
  // Set when the Client is archived: they and their Weddings leave every list.
  archivedOn: text("archived_on"),
  createdAt: createdAt(),
});

// A Venue the Florist works at. Typed once, then offered as the Florist types it again.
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

// A Wedding, from the couple's first enquiry to done. Its Stage is the Folder it is filed in.
export const weddings = sqliteTable(
  "weddings",
  {
    id: id(),
    clientId: text("client_id")
      .notNull()
      .references(() => clients.id),
    title: text("title").notNull(),
    // An exact date, or a rough one in words ("summer 2028"), or neither.
    date: text("date"),
    roughDate: text("rough_date"),
    venueId: text("venue_id").references(() => venues.id),
    budgetPence: integer("budget_pence"),
    source: text("source").$type<Source>(),
    // Always given by the use case. The column's old default ("consultation") stays in the
    // database: changing it means rebuilding the table, and dropping it would cascade (0012).
    stage: text("stage").$type<Stage>().notNull(),
    // A Lost Wedding keeps the Stage it was lost at.
    lostOn: text("lost_on"),
    lostReason: lostReason(),
    lostNote: text("lost_note"),
    archivedOn: text("archived_on"),
    // When they first got in touch.
    createdAt: createdAt(),
  },
  (t) => [index("weddings_client_idx").on(t.clientId)],
);

// Something in a Wedding's folder that the app made: a Note, a Meeting, the Proposal, an
// Invoice or the Day sheet (ADR 0008). Each kind keeps its facts in its own table, under the
// same id. Never an uploaded file.
export const papers = sqliteTable(
  "papers",
  {
    id: id(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    kind: text("kind").$type<PaperKind>().notNull(),
    // The Florist's own title, for Notes. The other kinds are titled by their facts.
    title: text("title"),
    createdAt: createdAt(),
    // Moved on by the use cases whenever the Paper changes.
    updatedAt: madeNow("updated_at"),
  },
  (t) => [index("papers_wedding_idx").on(t.weddingId)],
);

// A Note: whatever the Florist writes down about a Wedding. A Wedding has as many as she likes.
export const notes = sqliteTable(
  "notes",
  {
    id: paperId(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    body: text("body"),
  },
  (t) => [index("notes_wedding_idx").on(t.weddingId)],
);

// The Day sheet: a Wedding's one run sheet for the day itself.
export const daySheets = sqliteTable(
  "day_sheets",
  {
    id: paperId(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    ceremonyTime: text("ceremony_time"),
    arrivalTime: text("arrival_time"),
    takedown: text("takedown"),
    venueContact: text("venue_contact"),
    notes: text("notes"),
    customDetails: text("custom_details", { mode: "json" }).$type<CustomDetail[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("day_sheets_wedding_idx").on(t.weddingId)],
);

// A dated conversation with the couple about their Wedding.
export const meetings = sqliteTable(
  "meetings",
  {
    id: paperId(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    purpose: text("purpose").$type<MeetingPurpose>().notNull(),
    format: text("format").$type<MeetingFormat>().notNull(),
    date: text("date").notNull(),
    time: text("time"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("meetings_wedding_idx").on(t.weddingId)],
);

// A Wedding's one Proposal, a living document: the unique index stops a double click making two.
export const proposals = sqliteTable(
  "proposals",
  {
    id: paperId(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    // The day the Florist last sent it to the couple.
    sentOn: text("sent_on"),
    canvaUrl: text("canva_url"),
    // Headline, taken from the Wedding when the Proposal is started.
    names: text("names"),
    date: text("date"),
    venue: text("venue"),
    sections: text("sections", { mode: "json" }).$type<ProposalSection[]>().notNull().default([]),
    fees: text("fees", { mode: "json" }).$type<ProposalFee[]>().notNull().default([]),
    depositPercent: integer("deposit_percent").notNull().default(10),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("proposals_wedding_idx").on(t.weddingId)],
);

// A request for payment, labelled with the Wedding it is for so money figures need nothing else.
export const invoices = sqliteTable(
  "invoices",
  {
    id: paperId(),
    number: text("number").notNull().unique(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id),
    label: text("label").notNull(),
    kind: text("kind", { enum: ["deposit", "final", "extra"] }).notNull(),
    description: text("description").notNull(),
    amountPence: integer("amount_pence").notNull(),
    status: text("status", { enum: ["draft", "sent", "paid", "void"] }).notNull().default("draft"),
    issuedOn: text("issued_on"),
    dueOn: text("due_on"),
    paidAt: text("paid_at"),
    // From the payments port when the Invoice is sent.
    stripeInvoiceId: text("stripe_invoice_id"),
    stripeUrl: text("stripe_url"),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_wedding_idx").on(t.weddingId), index("invoices_status_idx").on(t.status)],
);

// Each answer to a "Move to …?" prompt, so prompts the Florist always accepts can become rules.
export const stagePrompts = sqliteTable("stage_prompts", {
  id: id(),
  weddingId: text("wedding_id")
    .notNull()
    .references(() => weddings.id, { onDelete: "cascade" }),
  after: text("after").notNull(),
  suggested: text("suggested").$type<Stage>().notNull(),
  accepted: integer("accepted", { mode: "boolean" }).notNull(),
  answeredAt: createdAt(),
});

export const settings = sqliteTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

// Days the Florist has blocked out, such as a holiday.
export const timeOff = sqliteTable("time_off", {
  id: id(),
  from: text("from_date").notNull(),
  to: text("to_date").notNull(),
  note: text("note"),
  createdAt: createdAt(),
});

// Insights context: facts gathered about booked Weddings, kept as JSON for later analysis.
// It reads the rest of the book but nothing else reads or writes these rows.
export const insightSnapshots = sqliteTable(
  "insight_snapshots",
  {
    id: id(),
    kind: text("kind", { enum: ["booked_wedding"] }).notNull(),
    weddingId: text("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    takenOn: text("taken_on").notNull(),
    data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("insight_snapshots_wedding_kind_day_idx").on(t.weddingId, t.kind, t.takenOn)],
);
