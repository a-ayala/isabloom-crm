ALTER TABLE `proposals` ADD `palette_colours` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `proposals` ADD `palette` text;--> statement-breakpoint
-- A palette written as a section, with no prices, moves into the Proposal's own palette and leaves the sections.
UPDATE `proposals` SET `palette` = (
  SELECT s.value ->> 'description' FROM json_each(`proposals`.`sections`) AS s
  WHERE lower(trim(s.value ->> 'title')) IN ('colour palette', 'color palette', 'palette', 'colours', 'colors')
    AND json_array_length(s.value, '$.options') = 0
  ORDER BY s.key LIMIT 1
);--> statement-breakpoint
UPDATE `proposals` SET `sections` = (
  SELECT json_group_array(json(section_json)) FROM (
    SELECT s.value AS section_json FROM json_each(`proposals`.`sections`) AS s
    WHERE s.key IS NOT (
      SELECT min(p.key) FROM json_each(`proposals`.`sections`) AS p
      WHERE lower(trim(p.value ->> 'title')) IN ('colour palette', 'color palette', 'palette', 'colours', 'colors')
        AND json_array_length(p.value, '$.options') = 0
    )
    ORDER BY s.key
  )
)
WHERE `palette` IS NOT NULL;
