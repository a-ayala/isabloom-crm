ALTER TABLE `jobs` ADD `time` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `time_rough` integer DEFAULT false NOT NULL;