-- A Proposal option is now a price with an optional description: its old name is folded into the description.
-- An unnamed option was saved as "Option", so that name is dropped rather than kept.
UPDATE `proposals` SET `sections` = (
  SELECT json_group_array(json(section_json)) FROM (
    SELECT json_set(s.value, '$.options', json((
      SELECT json_group_array(json(option_json)) FROM (
        SELECT json_object(
          'description',
          CASE
            WHEN coalesce(o.value ->> 'label', '') IN ('', 'Option') THEN coalesce(o.value ->> 'description', '')
            WHEN coalesce(o.value ->> 'description', '') = '' THEN o.value ->> 'label'
            ELSE (o.value ->> 'label') || ': ' || (o.value ->> 'description')
          END,
          'pricePence', o.value ->> 'pricePence'
        ) AS option_json
        FROM json_each(s.value, '$.options') AS o
        ORDER BY o.key
      )
    ))) AS section_json
    FROM json_each(`proposals`.`sections`) AS s
    ORDER BY s.key
  )
);
