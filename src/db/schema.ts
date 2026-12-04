import { sql } from "drizzle-orm";
import type { CustomDetail, Folder, LostReason, MeetingFormat, MeetingPurpose, EntryKind, ProposalFee, ProposalMadeIn, ProposalSection, Source } from "@/core";
import { integer, sqliteTable, text, index, uniqueIndex } from "drizzle-orm/sqlite-core";

// Money is stored as whole pence. Dates are ISO strings: YYYY-MM-DD for calendar dates,
// full ISO timestamps for moments. Times of day are HH:MM.

const id = () => text("id").primaryKey().$defaultFn(() => crypto.randomUUID());
// A kind's record shares its Entry's id, and goes when the Entry does.
const entryId = () =>
  text("id")
    .primaryKey()
    .references(() => entries.id, { onDelete: "cascade" });
const madeNow = (name: string) => text(name).notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`);
const createdAt = () => madeNow("created_at");
const lostReason = () => text("lost_reason").$type<LostReason>();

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

// A Couple: one record for the two people and their wedding, and the binder of everything
// about them. Its Folder is the drawer the Florist has filed it in (ADR 0009).
export const couples = sqliteTable(
  "couples",
  {
    id: id(),
    names: text("names").notNull(),
    email: text("email"),
    phone: text("phone"),
    // Who is paying, when it isn't the couple, such as "Bride's parents".
    payer: text("payer"),
    date: text("date"),
    // When there's no date yet, roughly when, as typed: "summer 2028".
    roughDate: text("rough_date"),
    venueId: text("venue_id").references(() => venues.id),
    budgetPence: integer("budget_pence"),
    source: text("source").$type<Source>(),
    folder: text("folder").$type<Folder>().notNull(),
    // Why they didn't go ahead, kept only while they are in Lost.
    lostReason: lostReason(),
    lostNote: text("lost_note"),
    // Set when the Couple is archived: they leave every list, and their paid Invoices stay in the money figures.
    archivedOn: text("archived_on"),
    createdAt: createdAt(),
  },
  (t) => [index("couples_folder_idx").on(t.folder)],
);

// Something in a Couple's binder: their Enquiry, a Note, the Proposal, an Invoice, the Day
// sheet or a Link (ADR 0009). Each kind keeps its facts in its own table, under the same id.
export const entries = sqliteTable(
  "entries",
  {
    id: id(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    kind: text("kind").$type<EntryKind>().notNull(),
    // The Florist's own title, for Notes and Links. The other kinds are titled by their facts.
    title: text("title"),
    createdAt: createdAt(),
    // Moved on by the use cases whenever the Entry changes.
    updatedAt: madeNow("updated_at"),
  },
  (t) => [index("entries_couple_idx").on(t.coupleId)],
);

// Their Enquiry: what the couple sent when they got in touch, as received. When it came is
// its Entry's createdAt.
export const enquiries = sqliteTable(
  "enquiries",
  {
    id: entryId(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    message: text("message"),
  },
  (t) => [index("enquiries_couple_idx").on(t.coupleId)],
);

// A Note: whatever the Florist writes down about a Couple. A Couple has as many as she likes.
export const notes = sqliteTable(
  "notes",
  {
    id: entryId(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    body: text("body"),
  },
  (t) => [index("notes_couple_idx").on(t.coupleId)],
);

// The Day sheet: a Couple's one run sheet for the day itself.
export const daySheets = sqliteTable(
  "day_sheets",
  {
    id: entryId(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    ceremonyTime: text("ceremony_time"),
    arrivalTime: text("arrival_time"),
    takedown: text("takedown"),
    venueContact: text("venue_contact"),
    notes: text("notes"),
    customDetails: text("custom_details", { mode: "json" }).$type<CustomDetail[]>().notNull().default([]),
  },
  (t) => [uniqueIndex("day_sheets_couple_idx").on(t.coupleId)],
);

// A Link: a web address kept in a Couple's binder, such as their Pinterest board.
export const links = sqliteTable(
  "links",
  {
    id: entryId(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
  },
  (t) => [index("links_couple_idx").on(t.coupleId)],
);

// A dated conversation with the couple: a call or a visit to the venue. Meetings sit beside a
// Couple's binder, on its contents page and the calendar, and are not Entries (ADR 0009).
export const meetings = sqliteTable(
  "meetings",
  {
    id: id(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    purpose: text("purpose").$type<MeetingPurpose>().notNull(),
    format: text("format").$type<MeetingFormat>().notNull(),
    date: text("date").notNull(),
    time: text("time"),
    notes: text("notes"),
    createdAt: createdAt(),
  },
  (t) => [index("meetings_couple_idx").on(t.coupleId)],
);

// A Couple's one Proposal, a living document: the unique index stops a double click making two.
export const proposals = sqliteTable(
  "proposals",
  {
    id: entryId(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    // Built in the editor, or made by hand in Canva: then only its link and price are kept (ADR 0012).
    madeIn: text("made_in").$type<ProposalMadeIn>().notNull().default("editor"),
    canvaUrl: text("canva_url"),
    canvaPricePence: integer("canva_price_pence"),
    // Headline, taken from the Couple when the Proposal is started.
    names: text("names"),
    date: text("date"),
    venue: text("venue"),
    sections: text("sections", { mode: "json" }).$type<ProposalSection[]>().notNull().default([]),
    fees: text("fees", { mode: "json" }).$type<ProposalFee[]>().notNull().default([]),
    // Every Proposal has a colour palette: the colours picked, and a few words about them.
    paletteColours: text("palette_colours", { mode: "json" }).$type<string[]>().notNull().default([]),
    palette: text("palette"),
    // The words for the Proposal pages' vision page and summary (rich text).
    style: text("style"),
    flowers: text("flowers"),
    notes: text("notes"),
    // Gallery Photos for the vision page, in order.
    stylePhotos: text("style_photos", { mode: "json" }).$type<string[]>().notNull().default([]),
    flowerPhotos: text("flower_photos", { mode: "json" }).$type<string[]>().notNull().default([]),
    // The last PDF made of the Proposal pages, kept in R2 (FILES) under pdfKey, and when.
    pdfKey: text("pdf_key"),
    pdfMadeAt: text("pdf_made_at"),
    depositPercent: integer("deposit_percent").notNull().default(10),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("proposals_couple_idx").on(t.coupleId)],
);

// A request for payment, labelled with the Couple it is for so money figures need nothing else.
export const invoices = sqliteTable(
  "invoices",
  {
    id: entryId(),
    number: text("number").notNull().unique(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id),
    label: text("label").notNull(),
    // Through Stripe: a Deposit, Final balance or Extra. Or her own Wedding invoice, with the Deposit and balance in one.
    kind: text("kind", { enum: ["deposit", "final", "extra", "wedding"] }).notNull(),
    description: text("description").notNull(),
    // A Wedding invoice's total.
    amountPence: integer("amount_pence").notNull(),
    // A Wedding invoice's Deposit, inside its total: what it is, when it is due and when it was paid.
    // Its `dueOn` is when the balance is due, and `paidAt` when the whole of it was paid.
    depositPence: integer("deposit_pence"),
    depositDueOn: text("deposit_due_on"),
    depositPaidAt: text("deposit_paid_at"),
    // The last PDF made of a Wedding invoice, kept in R2 (FILES) under pdfKey, and when.
    pdfKey: text("pdf_key"),
    pdfMadeAt: text("pdf_made_at"),
    status: text("status", { enum: ["draft", "sent", "paid", "void"] }).notNull().default("draft"),
    issuedOn: text("issued_on"),
    dueOn: text("due_on"),
    paidAt: text("paid_at"),
    // From the payments port when the Invoice is sent.
    stripeInvoiceId: text("stripe_invoice_id"),
    stripeUrl: text("stripe_url"),
    createdAt: createdAt(),
  },
  (t) => [index("invoices_couple_idx").on(t.coupleId), index("invoices_status_idx").on(t.status)],
);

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

// A Photo in the Florist's Gallery. The file itself is in R2 (the FILES bucket) under `key`.
// A named set of Photos in the Gallery (Flowers, Ceremonies…). A Photo is in one Album or none.
export const photoAlbums = sqliteTable(
  "photo_albums",
  {
    id: id(),
    name: text("name").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("photo_albums_name_idx").on(t.name)],
);

export const photos = sqliteTable("photos", {
  id: id(),
  name: text("name").notNull(),
  albumId: text("album_id"),
  tags: text("tags", { mode: "json" }).$type<string[]>().notNull().default([]),
  key: text("key").notNull(),
  contentType: text("content_type").notNull(),
  bytes: integer("bytes").notNull(),
  createdAt: createdAt(),
});

// Insights context: facts gathered about booked Couples, kept as JSON for later analysis.
// It reads the rest of the book but nothing else reads or writes these rows.
export const insightSnapshots = sqliteTable(
  "insight_snapshots",
  {
    id: id(),
    kind: text("kind", { enum: ["booked_wedding"] }).notNull(),
    coupleId: text("couple_id")
      .notNull()
      .references(() => couples.id, { onDelete: "cascade" }),
    takenOn: text("taken_on").notNull(),
    data: text("data", { mode: "json" }).$type<Record<string, unknown>>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("insight_snapshots_couple_kind_day_idx").on(t.coupleId, t.kind, t.takenOn)],
);
