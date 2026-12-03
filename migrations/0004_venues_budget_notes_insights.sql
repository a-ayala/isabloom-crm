CREATE TABLE `insight_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`job_id` text NOT NULL,
	`taken_on` text NOT NULL,
	`data` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `insight_snapshots_job_kind_day_idx` ON `insight_snapshots` (`job_id`,`kind`,`taken_on`);--> statement-breakpoint
CREATE TABLE `venues` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`key` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `venues_key_idx` ON `venues` (`key`);--> statement-breakpoint
ALTER TABLE `jobs` ADD `venue_id` text REFERENCES venues(id);--> statement-breakpoint
ALTER TABLE `jobs` ADD `budget_pence` integer;--> statement-breakpoint
ALTER TABLE `jobs` ADD `notes` text;--> statement-breakpoint
-- Data: every venue typed on a Job becomes a Venue, matched case-insensitively.
INSERT INTO `venues` (`id`, `name`, `key`)
  SELECT lower(hex(randomblob(16))), min(trim(`venue`)), lower(trim(`venue`))
  FROM `jobs` WHERE `venue` IS NOT NULL AND trim(`venue`) <> ''
  GROUP BY lower(trim(`venue`));--> statement-breakpoint
UPDATE `jobs` SET `venue_id` = (SELECT `v`.`id` FROM `venues` `v` WHERE `v`.`key` = lower(trim(`jobs`.`venue`)))
  WHERE `venue` IS NOT NULL AND trim(`venue`) <> '';--> statement-breakpoint
-- Data: arrival times move into the Job's notes before the columns go.
UPDATE `jobs` SET `notes` = 'Arrive ' || CASE WHEN `time_rough` THEN 'about ' ELSE '' END || `time`
  WHERE `time` IS NOT NULL;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `venue`;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `time`;--> statement-breakpoint
ALTER TABLE `jobs` DROP COLUMN `time_rough`;