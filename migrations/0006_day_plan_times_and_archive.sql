ALTER TABLE `clients` ADD `archived_on` text;--> statement-breakpoint
ALTER TABLE `day_plans` ADD `setup_until` text;--> statement-breakpoint
ALTER TABLE `jobs` ADD `archived_on` text;--> statement-breakpoint
-- Day plan times become time-of-day fields (HH:MM). Pad "8:00" to "08:00".
UPDATE `day_plans` SET `delivery_time` = '0' || `delivery_time` WHERE `delivery_time` GLOB '[0-9]:[0-5][0-9]';--> statement-breakpoint
UPDATE `day_plans` SET `setup_time` = '0' || `setup_time` WHERE `setup_time` GLOB '[0-9]:[0-5][0-9]*';--> statement-breakpoint
UPDATE `day_plans` SET `breakdown_time` = '0' || `breakdown_time` WHERE `breakdown_time` GLOB '[0-9]:[0-5][0-9]';--> statement-breakpoint
-- A set-up written "08:30 to 11:30" becomes a start and a finish.
UPDATE `day_plans` SET `setup_until` = substr(`setup_time`, 10, 5), `setup_time` = substr(`setup_time`, 1, 5)
  WHERE `setup_time` GLOB '[0-2][0-9]:[0-5][0-9] to [0-2][0-9]:[0-5][0-9]';--> statement-breakpoint
-- Anything else that isn't a time moves into the plan's notes, so nothing is lost.
UPDATE `day_plans` SET `notes` = coalesce(`notes` || char(10), '') || 'Delivery: ' || `delivery_time`, `delivery_time` = NULL
  WHERE `delivery_time` IS NOT NULL AND NOT (`delivery_time` GLOB '[0-1][0-9]:[0-5][0-9]' OR `delivery_time` GLOB '2[0-3]:[0-5][0-9]');--> statement-breakpoint
UPDATE `day_plans` SET `notes` = coalesce(`notes` || char(10), '') || 'Set-up: ' || `setup_time`, `setup_time` = NULL
  WHERE `setup_time` IS NOT NULL AND NOT (`setup_time` GLOB '[0-1][0-9]:[0-5][0-9]' OR `setup_time` GLOB '2[0-3]:[0-5][0-9]');--> statement-breakpoint
UPDATE `day_plans` SET `notes` = coalesce(`notes` || char(10), '') || 'Breakdown: ' || `breakdown_time`, `breakdown_time` = NULL
  WHERE `breakdown_time` IS NOT NULL AND NOT (`breakdown_time` GLOB '[0-1][0-9]:[0-5][0-9]' OR `breakdown_time` GLOB '2[0-3]:[0-5][0-9]');
