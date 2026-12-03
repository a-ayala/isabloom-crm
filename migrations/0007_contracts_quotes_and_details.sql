CREATE TABLE `contracts` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`title` text NOT NULL,
	`venue_id` text,
	`notes` text,
	`stage` text NOT NULL,
	`lost_reason` text,
	`lost_on` text,
	`start_date` text NOT NULL,
	`end_date` text,
	`every_days` integer NOT NULL,
	`per_visit_pence` integer,
	`billing` text DEFAULT 'monthly' NOT NULL,
	`archived_on` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`venue_id`) REFERENCES `venues`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `contracts_client_idx` ON `contracts` (`client_id`);--> statement-breakpoint
-- Contracts move out of jobs into their own table, keeping their ids.
INSERT INTO `contracts`("id", "client_id", "title", "venue_id", "notes", "stage", "lost_reason", "lost_on", "start_date", "end_date", "every_days", "per_visit_pence", "billing", "archived_on", "created_at")
  SELECT "id", "client_id", "title", "venue_id", "notes", coalesce("stage", 'Enquiry'), "lost_reason", "lost_on", coalesce("start_date", "date", date('now')), "end_date", coalesce("every_days", 14), "per_visit_pence", coalesce("billing", 'monthly'), "archived_on", "created_at"
  FROM `jobs` WHERE "type" = 'contract';--> statement-breakpoint
CREATE TABLE `quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text,
	`contract_id` text,
	`title` text NOT NULL,
	`lines` text DEFAULT '[]' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`sent_on` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `quotes_job_idx` ON `quotes` (`job_id`);--> statement-breakpoint
CREATE INDEX `quotes_contract_idx` ON `quotes` (`contract_id`);--> statement-breakpoint
CREATE TABLE `__new_contract_pauses` (
	`id` text PRIMARY KEY NOT NULL,
	`contract_id` text NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text,
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_contract_pauses`("id", "contract_id", "from_date", "to_date") SELECT "id", "job_id", "from_date", "to_date" FROM `contract_pauses` WHERE "job_id" IN (SELECT "id" FROM `contracts`);--> statement-breakpoint
DROP TABLE `contract_pauses`;--> statement-breakpoint
ALTER TABLE `__new_contract_pauses` RENAME TO `contract_pauses`;--> statement-breakpoint
CREATE INDEX `contract_pauses_contract_idx` ON `contract_pauses` (`contract_id`);--> statement-breakpoint
CREATE TABLE `__new_skipped_visits` (
	`contract_id` text NOT NULL,
	`date` text NOT NULL,
	PRIMARY KEY(`contract_id`, `date`),
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_skipped_visits`("contract_id", "date") SELECT "job_id", "date" FROM `skipped_visits` WHERE "job_id" IN (SELECT "id" FROM `contracts`);--> statement-breakpoint
DROP TABLE `skipped_visits`;--> statement-breakpoint
ALTER TABLE `__new_skipped_visits` RENAME TO `skipped_visits`;--> statement-breakpoint
CREATE TABLE `__new_visit_moves` (
	`contract_id` text NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text NOT NULL,
	PRIMARY KEY(`contract_id`, `from_date`),
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
INSERT INTO `__new_visit_moves`("contract_id", "from_date", "to_date") SELECT "job_id", "from_date", "to_date" FROM `visit_moves` WHERE "job_id" IN (SELECT "id" FROM `contracts`);--> statement-breakpoint
DROP TABLE `visit_moves`;--> statement-breakpoint
ALTER TABLE `__new_visit_moves` RENAME TO `visit_moves`;--> statement-breakpoint
CREATE TABLE `__new_invoices` (
	`id` text PRIMARY KEY NOT NULL,
	`number` text NOT NULL,
	`job_id` text,
	`contract_id` text,
	`kind` text NOT NULL,
	`description` text NOT NULL,
	`amount_pence` integer NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`issued_on` text,
	`due_on` text,
	`paid_at` text,
	`period` text,
	`visit_date` text,
	`stripe_invoice_id` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_invoices`("id", "number", "job_id", "contract_id", "kind", "description", "amount_pence", "status", "issued_on", "due_on", "paid_at", "period", "visit_date", "stripe_invoice_id", "created_at") SELECT "id", "number",
  CASE WHEN "job_id" IN (SELECT "id" FROM `contracts`) THEN NULL ELSE "job_id" END,
  CASE WHEN "job_id" IN (SELECT "id" FROM `contracts`) THEN "job_id" ELSE NULL END,
  "kind", "description", "amount_pence", "status", "issued_on", "due_on", "paid_at", "period", "visit_date", "stripe_invoice_id", "created_at" FROM `invoices`;--> statement-breakpoint
DROP TABLE `invoices`;--> statement-breakpoint
ALTER TABLE `__new_invoices` RENAME TO `invoices`;--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_number_unique` ON `invoices` (`number`);--> statement-breakpoint
CREATE INDEX `invoices_job_idx` ON `invoices` (`job_id`);--> statement-breakpoint
CREATE INDEX `invoices_contract_idx` ON `invoices` (`contract_id`);--> statement-breakpoint
CREATE INDEX `invoices_status_idx` ON `invoices` (`status`);--> statement-breakpoint
ALTER TABLE `consultations` ADD `contract_id` text REFERENCES contracts(id);--> statement-breakpoint
UPDATE `consultations` SET "contract_id" = "job_id", "job_id" = NULL WHERE "job_id" IN (SELECT "id" FROM `contracts`);--> statement-breakpoint
-- Events and Contracts are priced with Quotes now; Proposals are for Weddings. An earlier
-- proposal becomes a one-line quote for the price it set, with the same status.
INSERT INTO `quotes`("job_id", "contract_id", "title", "lines", "status", "sent_on", "notes", "id", "created_at")
  SELECT
    CASE WHEN j."type" = 'contract' THEN NULL ELSE p."job_id" END,
    CASE WHEN j."type" = 'contract' THEN p."job_id" ELSE NULL END,
    'Quote',
    json_array(json_object('description', CASE WHEN j."type" = 'contract' THEN 'Each visit' ELSE j."title" END, 'pricePence', coalesce(CASE WHEN j."type" = 'contract' THEN j."per_visit_pence" ELSE j."value_pence" END, 0))),
    CASE p."status" WHEN 'generated' THEN 'draft' ELSE p."status" END,
    p."sent_on",
    'Moved from the earlier proposal.',
    p."id",
    p."created_at"
  FROM `proposals` p JOIN `jobs` j ON j."id" = p."job_id"
  WHERE j."type" <> 'wedding';--> statement-breakpoint
DELETE FROM `proposals` WHERE "job_id" IN (SELECT "id" FROM `jobs` WHERE "type" <> 'wedding');--> statement-breakpoint
DELETE FROM `day_plans` WHERE "job_id" IN (SELECT "id" FROM `contracts`);--> statement-breakpoint
DELETE FROM `insight_snapshots` WHERE "job_id" IN (SELECT "id" FROM `contracts`);--> statement-breakpoint
DELETE FROM `jobs` WHERE "type" = 'contract';--> statement-breakpoint
ALTER TABLE `jobs` ADD `contract_id` text REFERENCES contracts(id);--> statement-breakpoint
CREATE INDEX `jobs_contract_idx` ON `jobs` (`contract_id`);--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `start_date`;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `end_date`;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `every_days`;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `per_visit_pence`;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `billing`;