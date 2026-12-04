CREATE TABLE `photo_albums` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `photo_albums_name_idx` ON `photo_albums` (`name`);--> statement-breakpoint
ALTER TABLE `photos` ADD `album_id` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `made_in` text DEFAULT 'editor' NOT NULL;--> statement-breakpoint
ALTER TABLE `proposals` ADD `canva_price_pence` integer;--> statement-breakpoint
ALTER TABLE `proposals` ADD `pdf_key` text;--> statement-breakpoint
ALTER TABLE `proposals` ADD `pdf_made_at` text;--> statement-breakpoint
-- The Canva sign-in is no longer used (ADR 0012).
DELETE FROM `settings` WHERE `key` IN ('canva_access_token', 'canva_refresh_token', 'canva_expires_at');
