-- ADR 0007: the book is cut back to Weddings. The old tables held sample data only, so they
-- are dropped and the wedding tables made fresh rather than converted. Settings and Time off are kept.
PRAGMA defer_foreign_keys = on;
--> statement-breakpoint
DROP TABLE `insight_snapshots`;
--> statement-breakpoint
DROP TABLE `invoices`;
--> statement-breakpoint
DROP TABLE `proposals`;
--> statement-breakpoint
DROP TABLE `quotes`;
--> statement-breakpoint
DROP TABLE `consultations`;
--> statement-breakpoint
DROP TABLE `day_plans`;
--> statement-breakpoint
DROP TABLE `skipped_visits`;
--> statement-breakpoint
DROP TABLE `visit_moves`;
--> statement-breakpoint
DROP TABLE `contract_pauses`;
--> statement-breakpoint
DROP TABLE `jobs`;
--> statement-breakpoint
DROP TABLE `contracts`;
--> statement-breakpoint
DROP TABLE `clients`;
--> statement-breakpoint
DROP TABLE `venues`;
--> statement-breakpoint
CREATE TABLE `clients` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`phone` text,
	`payer` text,
	`notes` text,
	`archived_on` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `venues` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`key` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `venues_key_idx` ON `venues` (`key`);
--> statement-breakpoint
CREATE TABLE `weddings` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`enquiry_id` text,
	`title` text NOT NULL,
	`date` text,
	`rough_date` text,
	`venue_id` text,
	`budget_pence` integer,
	`notes` text,
	`stage` text DEFAULT 'consultation' NOT NULL,
	`lost_on` text,
	`lost_reason` text,
	`lost_note` text,
	`ceremony_time` text,
	`arrival_time` text,
	`takedown` text,
	`venue_contact` text,
	`day_notes` text,
	`custom_details` text DEFAULT '[]' NOT NULL,
	`archived_on` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`venue_id`) REFERENCES `venues`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `weddings_client_idx` ON `weddings` (`client_id`);
--> statement-breakpoint
CREATE TABLE `enquiries` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text,
	`phone` text,
	`date` text,
	`rough_date` text,
	`venue_id` text,
	`source` text,
	`budget_pence` integer,
	`notes` text,
	`wedding_id` text,
	`closed_on` text,
	`lost_reason` text,
	`lost_note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`venue_id`) REFERENCES `venues`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `enquiries_wedding_idx` ON `enquiries` (`wedding_id`);
--> statement-breakpoint
CREATE TABLE `meetings` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`purpose` text NOT NULL,
	`format` text NOT NULL,
	`date` text NOT NULL,
	`time` text,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `meetings_wedding_idx` ON `meetings` (`wedding_id`);
--> statement-breakpoint
CREATE TABLE `proposals` (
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
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `proposals_wedding_idx` ON `proposals` (`wedding_id`);
--> statement-breakpoint
CREATE TABLE `invoices` (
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
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `invoices_number_unique` ON `invoices` (`number`);
--> statement-breakpoint
CREATE INDEX `invoices_wedding_idx` ON `invoices` (`wedding_id`);
--> statement-breakpoint
CREATE INDEX `invoices_status_idx` ON `invoices` (`status`);
--> statement-breakpoint
CREATE TABLE `stage_prompts` (
	`id` text PRIMARY KEY NOT NULL,
	`wedding_id` text NOT NULL,
	`after` text NOT NULL,
	`suggested` text NOT NULL,
	`accepted` integer NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `insight_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`wedding_id` text NOT NULL,
	`taken_on` text NOT NULL,
	`data` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`wedding_id`) REFERENCES `weddings`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `insight_snapshots_wedding_kind_day_idx` ON `insight_snapshots` (`wedding_id`,`kind`,`taken_on`);
