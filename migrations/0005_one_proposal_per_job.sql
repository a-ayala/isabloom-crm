-- Data: a double click could start two Proposals for one Job. Keep the one worked on most
-- (past draft first, then the most content, then the oldest) and remove the others.
DELETE FROM `proposals` WHERE `id` IN (
  SELECT `id` FROM (
    SELECT `id`, row_number() OVER (
      PARTITION BY `job_id`
      ORDER BY (`status` <> 'draft') DESC, length(`sections`) + length(`fees`) DESC, `created_at`, `id`
    ) AS `n`
    FROM `proposals`
  ) WHERE `n` > 1
);--> statement-breakpoint
CREATE UNIQUE INDEX `proposals_job_idx` ON `proposals` (`job_id`);
