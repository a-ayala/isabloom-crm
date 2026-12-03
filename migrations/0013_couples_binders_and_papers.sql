-- ADR 0009: Couples, binders and Papers. A Client and their Wedding become one Couple, filed in
-- a Folder (Enquiring, Prospect, Booked, Done or Lost). "Their enquiry" Notes become Enquiry
-- Papers, a Client's notes become a Note, Meetings stop being Papers, and stage prompts go.
-- Everything else is carried across.
--
-- Nothing old is dropped while a new row still points at it: the new tables are built beside
-- the old ones (pointing at the new `__new_papers`), the old ones are dropped children first so
-- no delete cascades, and then the new ones take the old names. Renaming rewrites the foreign
-- keys that name them.
PRAGMA defer_foreign_keys = on;
--> statement-breakpoint
CREATE TABLE `couples` (
	`id` text PRIMARY KEY NOT NULL,
	`names` text NOT NULL,
	`email` text,
	`phone` text,
	`payer` text,
	`date` text,
	`rough_date` text,
	`venue_id` text,
	`budget_pence` integer,
	`source` text,
	`folder` text NOT NULL,
	`lost_reason` text,
	`lost_note` text,
	`archived_on` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`venue_id`) REFERENCES `venues`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `couples` ("id", "names", "email", "phone", "payer", "date", "rough_date", "venue_id", "budget_pence", "source", "folder", "lost_reason", "lost_note", "archived_on", "created_at")
SELECT w."id", c."name", c."email", c."phone", c."payer", w."date", w."rough_date", w."venue_id", w."budget_pence", w."source",
	CASE
		WHEN w."lost_on" IS NOT NULL THEN 'lost'
		WHEN w."stage" = 'enquiry' THEN 'enquiring'
		WHEN w."stage" IN ('consultation', 'proposal') THEN 'prospect'
		ELSE w."stage"
	END,
	CASE WHEN w."lost_on" IS NOT NULL THEN w."lost_reason" END,
	CASE WHEN w."lost_on" IS NOT NULL THEN w."lost_note" END,
	COALESCE(w."archived_on", c."archived_on"),
	w."created_at"
FROM `weddings` w JOIN `clients` c ON c."id" = w."client_id";
--> statement-breakpoint
-- A Client's notes go in each of their Couples' binders as a Note, made when the Client was.
CREATE TABLE `__client_notes` AS
SELECT lower(hex(randomblob(16))) AS "id", w."id" AS "couple_id", c."notes" AS "body", c."created_at" AS "created_at"
FROM `weddings` w JOIN `clients` c ON c."id" = w."client_id"
WHERE trim(COALESCE(c."notes", '')) <> '';
--> statement-breakpoint
CREATE TABLE `__new_papers` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_papers` ("id", "couple_id", "kind", "title", "created_at", "updated_at")
SELECT "id", "wedding_id",
	CASE WHEN "kind" = 'note' AND "title" = 'Their enquiry' THEN 'enquiry' ELSE "kind" END,
	CASE WHEN "kind" = 'note' AND "title" = 'Their enquiry' THEN NULL ELSE "title" END,
	"created_at", "updated_at"
FROM `papers` WHERE "kind" <> 'meeting';
--> statement-breakpoint
INSERT INTO `__new_papers` ("id", "couple_id", "kind", "title", "created_at", "updated_at")
SELECT "id", "couple_id", 'note', 'About them', "created_at", "created_at" FROM `__client_notes`;
--> statement-breakpoint
CREATE TABLE `enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`message` text,
	FOREIGN KEY (`id`) REFERENCES `__new_papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `enquiries` ("id", "couple_id", "message")
SELECT n."id", n."wedding_id", n."body" FROM `notes` n JOIN `papers` p ON p."id" = n."id" WHERE p."title" = 'Their enquiry';
--> statement-breakpoint
CREATE TABLE `links` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`url` text NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `__new_papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `__new_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`body` text,
	FOREIGN KEY (`id`) REFERENCES `__new_papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_notes` ("id", "couple_id", "body")
SELECT n."id", n."wedding_id", n."body" FROM `notes` n JOIN `papers` p ON p."id" = n."id" WHERE p."title" IS NOT 'Their enquiry';
--> statement-breakpoint
INSERT INTO `__new_notes` ("id", "couple_id", "body") SELECT "id", "couple_id", "body" FROM `__client_notes`;
--> statement-breakpoint
CREATE TABLE `__new_day_sheets` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`ceremony_time` text,
	`arrival_time` text,
	`takedown` text,
	`venue_contact` text,
	`notes` text,
	`custom_details` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `__new_papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_day_sheets` ("id", "couple_id", "ceremony_time", "arrival_time", "takedown", "venue_contact", "notes", "custom_details")
SELECT "id", "wedding_id", "ceremony_time", "arrival_time", "takedown", "venue_contact", "notes", "custom_details" FROM `day_sheets`;
--> statement-breakpoint
CREATE TABLE `__new_proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`sent_on` text,
	`canva_url` text,
	`names` text,
	`date` text,
	`venue` text,
	`sections` text DEFAULT '[]' NOT NULL,
	`fees` text DEFAULT '[]' NOT NULL,
	`deposit_percent` integer DEFAULT 10 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `__new_papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_proposals` ("id", "couple_id", "sent_on", "canva_url", "names", "date", "venue", "sections", "fees", "deposit_percent", "created_at")
SELECT "id", "wedding_id", "sent_on", "canva_url", "names", "date", "venue", "sections", "fees", "deposit_percent", "created_at" FROM `proposals`;
--> statement-breakpoint
CREATE TABLE `__new_invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`couple_id` text NOT NULL,
	`label` text NOT NULL,
	`kind` text NOT NULL,
	`description` text NOT NULL,
	`amount_pence` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`issued_on` text,
	`due_on` text,
	`paid_at` text,
	`stripe_invoice_id` text,
	`stripe_url` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `__new_papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
-- Invoices are labelled with the couple's names now, as new ones are.
INSERT INTO `__new_invoices` ("id", "number", "couple_id", "label", "kind", "description", "amount_pence", "status", "issued_on", "due_on", "paid_at", "stripe_invoice_id", "stripe_url", "created_at")
SELECT i."id", i."number", i."wedding_id", c."names", i."kind", i."description", i."amount_pence", i."status", i."issued_on", i."due_on", i."paid_at", i."stripe_invoice_id", i."stripe_url", i."created_at"
FROM `invoices` i JOIN `couples` c ON c."id" = i."wedding_id";
--> statement-breakpoint
CREATE TABLE `__new_meetings` (
	`id` text PRIMARY KEY NOT NULL,
	`couple_id` text NOT NULL,
	`purpose` text NOT NULL,
	`format` text NOT NULL,
	`date` text NOT NULL,
	`time` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_meetings` ("id", "couple_id", "purpose", "format", "date", "time", "notes", "created_at")
SELECT "id", "wedding_id", "purpose", "format", "date", "time", "notes", "created_at" FROM `meetings`;
--> statement-breakpoint
CREATE TABLE `__new_insight_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`couple_id` text NOT NULL,
	`taken_on` text NOT NULL,
	`data` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`couple_id`) REFERENCES `couples`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_insight_snapshots` ("id", "kind", "couple_id", "taken_on", "data", "created_at")
SELECT "id", "kind", "wedding_id", "taken_on", "data", "created_at" FROM `insight_snapshots`;
--> statement-breakpoint
DROP TABLE `__client_notes`;--> statement-breakpoint
DROP TABLE `stage_prompts`;--> statement-breakpoint
DROP TABLE `insight_snapshots`;--> statement-breakpoint
DROP TABLE `meetings`;--> statement-breakpoint
DROP TABLE `invoices`;--> statement-breakpoint
DROP TABLE `proposals`;--> statement-breakpoint
DROP TABLE `day_sheets`;--> statement-breakpoint
DROP TABLE `notes`;--> statement-breakpoint
DROP TABLE `papers`;--> statement-breakpoint
DROP TABLE `weddings`;--> statement-breakpoint
DROP TABLE `clients`;--> statement-breakpoint
ALTER TABLE `__new_papers` RENAME TO `papers`;--> statement-breakpoint
ALTER TABLE `__new_notes` RENAME TO `notes`;--> statement-breakpoint
ALTER TABLE `__new_day_sheets` RENAME TO `day_sheets`;--> statement-breakpoint
ALTER TABLE `__new_proposals` RENAME TO `proposals`;--> statement-breakpoint
ALTER TABLE `__new_invoices` RENAME TO `invoices`;--> statement-breakpoint
ALTER TABLE `__new_meetings` RENAME TO `meetings`;--> statement-breakpoint
ALTER TABLE `__new_insight_snapshots` RENAME TO `insight_snapshots`;--> statement-breakpoint
CREATE INDEX `couples_folder_idx` ON `couples` (`folder`);--> statement-breakpoint
CREATE INDEX `papers_couple_idx` ON `papers` (`couple_id`);--> statement-breakpoint
CREATE INDEX `enquiries_couple_idx` ON `enquiries` (`couple_id`);--> statement-breakpoint
CREATE INDEX `notes_couple_idx` ON `notes` (`couple_id`);--> statement-breakpoint
CREATE INDEX `links_couple_idx` ON `links` (`couple_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `day_sheets_couple_idx` ON `day_sheets` (`couple_id`);--> statement-breakpoint
CREATE INDEX `meetings_couple_idx` ON `meetings` (`couple_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `proposals_couple_idx` ON `proposals` (`couple_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_number_unique` ON `invoices` (`number`);--> statement-breakpoint
CREATE INDEX `invoices_couple_idx` ON `invoices` (`couple_id`);--> statement-breakpoint
CREATE INDEX `invoices_status_idx` ON `invoices` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `insight_snapshots_couple_kind_day_idx` ON `insight_snapshots` (`couple_id`,`kind`,`taken_on`);
