CREATE TABLE `contract_pauses` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `contract_pauses_job_idx` ON `contract_pauses` (`job_id`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_consultations` (
	`id` text PRIMARY KEY NOT NULL,
	`client_id` text NOT NULL,
	`job_id` text,
	`mode` text DEFAULT 'video' NOT NULL,
	`date` text,
	`time` text,
	`title` text NOT NULL,
	`notes` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`client_id`) REFERENCES `clients`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
INSERT INTO `__new_consultations`("id", "client_id", "job_id", "mode", "date", "time", "title", "notes", "created_at") SELECT "id", "client_id", "job_id", 'video', "date", "time", "title", "notes", "created_at" FROM `consultations`;--> statement-breakpoint
DROP TABLE `consultations`;--> statement-breakpoint
ALTER TABLE `__new_consultations` RENAME TO `consultations`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
ALTER TABLE `proposals` ADD `names` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `date` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `venue` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `fees` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `proposals` ADD `deposit_percent` integer DEFAULT 10 NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` ADD `lost_reason` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `lost_on` text;--> statement-breakpoint
-- Data: Lost is now an outcome, not a Stage. The Stage it was lost at is unknown, so use Enquiry.
UPDATE `jobs` SET `lost_reason` = 'other', `lost_on` = date('now'), `stage` = 'Enquiry' WHERE `stage` = 'Lost';--> statement-breakpoint
-- Data: Events now have a Pipeline. Existing Events were taken as booked.
UPDATE `jobs` SET `stage` = CASE WHEN `date` < date('now') THEN 'Done' ELSE 'Booked' END WHERE `type` = 'event' AND `stage` IS NULL;--> statement-breakpoint
-- Data: Paused is now a Pause on the Schedule, not a Stage.
INSERT INTO `contract_pauses` (`id`, `job_id`, `from_date`, `to_date`) SELECT lower(hex(randomblob(16))), `id`, date('now'), NULL FROM `jobs` WHERE `type` = 'contract' AND `stage` = 'Paused';--> statement-breakpoint
UPDATE `jobs` SET `stage` = 'Active' WHERE `type` = 'contract' AND `stage` = 'Paused';
