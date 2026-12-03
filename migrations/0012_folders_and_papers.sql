-- ADR 0008: Folders and Papers. Every Wedding now starts as an Enquiry, so Enquiries become
-- Clients and Weddings, and what a Wedding holds becomes Papers. Everything is carried across.
--
-- The weddings table is changed in place, never rebuilt: dropping it would cascade and delete
-- its meetings, proposals, prompts and insights. Its stage column keeps its old default.
PRAGMA defer_foreign_keys = on;
--> statement-breakpoint
CREATE TABLE `day_sheets` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`ceremony_time` text,
	`arrival_time` text,
	`takedown` text,
	`venue_contact` text,
	`notes` text,
	`custom_details` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `day_sheets_wedding_idx` ON `day_sheets` (`wedding_id`);--> statement-breakpoint
CREATE TABLE `notes` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`body` text,
	FOREIGN KEY (`id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `notes_wedding_idx` ON `notes` (`wedding_id`);--> statement-breakpoint
CREATE TABLE `papers` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`kind` text NOT NULL,
	`title` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `papers_wedding_idx` ON `papers` (`wedding_id`);--> statement-breakpoint
--> statement-breakpoint
ALTER TABLE `weddings` ADD `source` text;
--> statement-breakpoint
-- Open and closed Enquiries become a Client and a Wedding at Enquiry, keeping their ids. A closed
-- one is Lost, with its reason and note.
INSERT INTO `clients` (`id`, `name`, `email`, `phone`, `created_at`)
SELECT `id`, `name`, `email`, `phone`, `created_at` FROM `enquiries` WHERE `wedding_id` IS NULL;
--> statement-breakpoint
INSERT INTO `weddings` (`id`, `client_id`, `title`, `date`, `rough_date`, `venue_id`, `budget_pence`, `source`, `stage`, `lost_on`, `lost_reason`, `lost_note`, `created_at`)
SELECT `id`, `id`, trim(`name`) || ' wedding', `date`, CASE WHEN `date` IS NULL THEN `rough_date` END, `venue_id`, `budget_pence`, `source`, 'enquiry', `closed_on`,
  CASE WHEN `closed_on` IS NOT NULL THEN `lost_reason` END, CASE WHEN `closed_on` IS NOT NULL THEN `lost_note` END, `created_at`
FROM `enquiries` WHERE `wedding_id` IS NULL;
--> statement-breakpoint
-- A converted Enquiry's Wedding keeps where they came from, and dates from when they got in touch.
UPDATE `weddings` SET
  `source` = (SELECT e.`source` FROM `enquiries` e WHERE e.`wedding_id` = `weddings`.`id`),
  `created_at` = min(`created_at`, coalesce((SELECT e.`created_at` FROM `enquiries` e WHERE e.`wedding_id` = `weddings`.`id`), `created_at`))
WHERE `id` IN (SELECT `wedding_id` FROM `enquiries` WHERE `wedding_id` IS NOT NULL);
--> statement-breakpoint
-- Each Enquiry's message becomes a Note, "Their enquiry", in its Wedding's folder.
INSERT INTO `papers` (`id`, `wedding_id`, `kind`, `title`, `created_at`, `updated_at`)
SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), coalesce(`wedding_id`, `id`), 'note', 'Their enquiry', `created_at`, `created_at`
FROM `enquiries` WHERE trim(coalesce(`notes`, '')) <> '' AND coalesce(`wedding_id`, `id`) IN (SELECT `id` FROM `weddings`);
--> statement-breakpoint
INSERT INTO `notes` (`id`, `wedding_id`, `body`)
SELECT p.`id`, p.`wedding_id`, e.`notes` FROM `papers` p JOIN `enquiries` e ON coalesce(e.`wedding_id`, e.`id`) = p.`wedding_id`
WHERE p.`kind` = 'note' AND p.`title` = 'Their enquiry';
--> statement-breakpoint
-- A Wedding's notes become a Note too, unless they are still just the enquiry's.
INSERT INTO `papers` (`id`, `wedding_id`, `kind`, `title`, `created_at`, `updated_at`)
SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), w.`id`, 'note', 'Notes', w.`created_at`, w.`created_at`
FROM `weddings` w WHERE trim(coalesce(w.`notes`, '')) <> ''
  AND NOT EXISTS (SELECT 1 FROM `enquiries` e WHERE e.`wedding_id` = w.`id` AND trim(coalesce(e.`notes`, '')) = trim(w.`notes`));
--> statement-breakpoint
INSERT INTO `notes` (`id`, `wedding_id`, `body`)
SELECT p.`id`, p.`wedding_id`, w.`notes` FROM `papers` p JOIN `weddings` w ON w.`id` = p.`wedding_id`
WHERE p.`kind` = 'note' AND p.`title` = 'Notes';
--> statement-breakpoint
-- A Wedding's day details become its Day sheet.
INSERT INTO `papers` (`id`, `wedding_id`, `kind`, `title`, `created_at`, `updated_at`)
SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', 1 + (abs(random()) % 4), 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))), `id`, 'day', NULL, `created_at`, `created_at` FROM `weddings`
WHERE `ceremony_time` IS NOT NULL OR `arrival_time` IS NOT NULL OR trim(coalesce(`takedown`, '')) <> '' OR trim(coalesce(`venue_contact`, '')) <> ''
  OR trim(coalesce(`day_notes`, '')) <> '' OR coalesce(`custom_details`, '[]') <> '[]';
--> statement-breakpoint
INSERT INTO `day_sheets` (`id`, `wedding_id`, `ceremony_time`, `arrival_time`, `takedown`, `venue_contact`, `notes`, `custom_details`)
SELECT p.`id`, w.`id`, w.`ceremony_time`, w.`arrival_time`, w.`takedown`, w.`venue_contact`, w.`day_notes`, w.`custom_details`
FROM `papers` p JOIN `weddings` w ON w.`id` = p.`wedding_id` WHERE p.`kind` = 'day';
--> statement-breakpoint
-- Meetings, Proposals and Invoices each get their Paper, under their own id.
INSERT INTO `papers` (`id`, `wedding_id`, `kind`, `title`, `created_at`, `updated_at`)
SELECT `id`, `wedding_id`, 'meeting', NULL, `created_at`, `created_at` FROM `meetings`;
--> statement-breakpoint
INSERT INTO `papers` (`id`, `wedding_id`, `kind`, `title`, `created_at`, `updated_at`)
SELECT `id`, `wedding_id`, 'proposal', NULL, `created_at`, `created_at` FROM `proposals`;
--> statement-breakpoint
INSERT INTO `papers` (`id`, `wedding_id`, `kind`, `title`, `created_at`, `updated_at`)
SELECT `id`, `wedding_id`, 'invoice', NULL, `created_at`, `created_at` FROM `invoices`;
--> statement-breakpoint
-- Their tables are rebuilt to point at their Paper. Nothing references them, so nothing cascades.
CREATE TABLE `__new_meetings` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`purpose` text NOT NULL,
	`format` text NOT NULL,
	`date` text NOT NULL,
	`time` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_meetings`("id", "wedding_id", "purpose", "format", "date", "time", "notes", "created_at") SELECT "id", "wedding_id", "purpose", "format", "date", "time", "notes", "created_at" FROM `meetings`;--> statement-breakpoint
DROP TABLE `meetings`;--> statement-breakpoint
ALTER TABLE `__new_meetings` RENAME TO `meetings`;--> statement-breakpoint
CREATE INDEX `meetings_wedding_idx` ON `meetings` (`wedding_id`);--> statement-breakpoint
CREATE TABLE `__new_proposals` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`sent_on` text,
	`canva_url` text,
	`names` text,
	`date` text,
	`venue` text,
	`sections` text DEFAULT '[]' NOT NULL,
	`fees` text DEFAULT '[]' NOT NULL,
	`deposit_percent` integer DEFAULT 10 NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_proposals`("id", "wedding_id", "sent_on", "canva_url", "names", "date", "venue", "sections", "fees", "deposit_percent", "created_at") SELECT "id", "wedding_id", "sent_on", "canva_url", "names", "date", "venue", "sections", "fees", "deposit_percent", "created_at" FROM `proposals`;--> statement-breakpoint
DROP TABLE `proposals`;--> statement-breakpoint
ALTER TABLE `__new_proposals` RENAME TO `proposals`;--> statement-breakpoint
CREATE UNIQUE INDEX `proposals_wedding_idx` ON `proposals` (`wedding_id`);--> statement-breakpoint
CREATE TABLE `__new_invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`wedding_id` text NOT NULL,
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
	FOREIGN KEY (`id`) REFERENCES `papers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_invoices`("id", "number", "wedding_id", "label", "kind", "description", "amount_pence", "status", "issued_on", "due_on", "paid_at", "stripe_invoice_id", "stripe_url", "created_at") SELECT "id", "number", "wedding_id", "label", "kind", "description", "amount_pence", "status", "issued_on", "due_on", "paid_at", "stripe_invoice_id", "stripe_url", "created_at" FROM `invoices`;--> statement-breakpoint
DROP TABLE `invoices`;--> statement-breakpoint
ALTER TABLE `__new_invoices` RENAME TO `invoices`;--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_number_unique` ON `invoices` (`number`);--> statement-breakpoint
CREATE INDEX `invoices_wedding_idx` ON `invoices` (`wedding_id`);--> statement-breakpoint
CREATE INDEX `invoices_status_idx` ON `invoices` (`status`);
--> statement-breakpoint
DROP TABLE `enquiries`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `enquiry_id`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `notes`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `ceremony_time`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `arrival_time`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `takedown`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `venue_contact`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `day_notes`;
--> statement-breakpoint
ALTER TABLE `weddings` DROP COLUMN `custom_details`;
