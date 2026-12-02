CREATE TABLE `day_plans` (
	`job_id` text PRIMARY KEY NOT NULL,
	`delivery_time` text,
	`setup_time` text,
	`breakdown_time` text,
	`on_site_contact` text,
	`access` text,
	`hire_items` text,
	`freelancers` text,
	`notes` text,
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `visit_moves` (
	`job_id` text NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text NOT NULL,
	PRIMARY KEY(`job_id`, `from_date`),
	FOREIGN KEY (`job_id`) REFERENCES `jobs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
-- Data: a Contract's Proposal Stage is now called Quoted.
UPDATE `jobs` SET `stage` = 'Quoted' WHERE `type` = 'contract' AND `stage` = 'Proposal';
