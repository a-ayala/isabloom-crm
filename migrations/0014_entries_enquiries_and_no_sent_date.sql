-- Papers are now Entries, the Enquiring folder is Enquiries, and a Proposal no longer keeps
-- the day it was sent. Hand-written: renaming the table keeps every row, and SQLite rewrites
-- the foreign keys that name it, so nothing is dropped and nothing cascades.
PRAGMA defer_foreign_keys = on;--> statement-breakpoint
ALTER TABLE `papers` RENAME TO `entries`;--> statement-breakpoint
DROP INDEX `papers_couple_idx`;--> statement-breakpoint
CREATE INDEX `entries_couple_idx` ON `entries` (`couple_id`);--> statement-breakpoint
UPDATE `couples` SET `folder` = 'enquiries' WHERE `folder` = 'enquiring';--> statement-breakpoint
ALTER TABLE `proposals` DROP COLUMN `sent_on`;
