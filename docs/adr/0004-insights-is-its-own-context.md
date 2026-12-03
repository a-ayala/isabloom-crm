# Insights is its own context, gathered weekly as JSON

Insights reads the rest of the book (Weddings, Proposals, Invoices) through the core's published functions, but nothing outside `src/insights` reads its rows, and its words (Snapshot, Insight) stay out of CONTEXT.md's other sections. A Cloudflare cron (`triggers` in `wrangler.jsonc`, Mondays 06:00 UTC) calls `scheduled` in `src/worker.ts`, which stores one Snapshot per booked Wedding per day in `insight_snapshots` as versioned JSON (`FACTS_VERSION`). We store raw facts rather than finished insights because we don't yet know which questions the Florist will ask; JSON lets the facts grow without a migration each time.

## Consequences

The Worker's `main` is now `src/worker.ts`, which hands requests to Astro's Cloudflare handler. Changing the facts' shape means bumping `FACTS_VERSION` and reading old versions where needed. A later handler turns Snapshots into Insights; until then the Settings page only shows how many were gathered and offers "Gather now".
