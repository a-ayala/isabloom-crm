CREATE TABLE `time_off` (
	`id` text PRIMARY KEY NOT NULL,
	`from_date` text NOT NULL,
	`to_date` text NOT NULL,
	`note` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
-- Talk over email is no longer recorded as a Consultation.
DELETE FROM `consultations` WHERE `mode` = 'email';
