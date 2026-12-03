---
name: core-first
description: How features are built here, with rules in src/core tested first in Vitest and pages kept thin. Use when adding or changing a status, amount, date rule, filter, suggestion or form field, when changing src/db/schema.ts or migrations, or when a page is about to work something out itself.
---

# Core first

ADR 0003: `src/core` **computes** every status, amount, filter and suggestion the Florist sees, and pages **display** them. An Astro page or component gets an answer from a core function and renders it. It never compares dates, adds up money or decides which actions a record allows, and neither does browser script. If a page needs a number or a status that core doesn't give yet, add the function to core first.

## The core's interface

- Plain TypeScript. Imports come only from other core files: no `astro`, `react`, `drizzle-orm` or `cloudflare:*`.
- No clock. A function that depends on the date takes `today: IsoDate`, and the page passes `today()` from `src/lib/format.ts` (Europe/London).
- Money is whole pence in `...Pence` names. Dates are `IsoDate` strings (`YYYY-MM-DD`), compared as strings, and moved with `addDays` / `addMonths` from `core/dates.ts`.
- Refusals are thrown as one sentence the Florist can read ("A paid invoice can't be marked void."). The action runner (`src/actions/run.ts`) carries the message back, and the page shows it as its error banner.
- `src/core/index.ts` is the interface. Export what callers need from it, import it as `@/core`, and have tests import from `./index`.
- Keep functions **deep**: one call answers the page's whole question (`invoiceActions(status)`, `suggestInvoice(...)`, `inWeddingFilter(...)`). Avoid handing the page helpers to stitch together.

## Where things go

| Path | Holds |
| --- | --- |
| `src/core/<area>.ts` + `<area>.test.ts` | The rules, with their tests next to them |
| `src/db/schema.ts` | D1 tables (Drizzle) |
| `src/app/<area>.ts` | The use cases (ADR 0006). Each reads through the `Store` port, asks core (`setWeddingStage` → `setStage`), then commits all its changes at once, so no route can skip the rule. `loadBook()` loads the whole book and pages compute from it |
| `src/app/use-cases.test.ts` | Use cases tested on `memoryStore()` from `src/adapters/memory.ts` |
| `src/adapters/d1.ts` | The `Store` on D1 through Drizzle. A new table needs adding to `TABLES` in `src/app/store.ts`, and no adapter code |
| `src/app/payments.ts` + `src/adapters/stand-in-stripe.ts` | The `Payments` port for sending Invoices through Stripe, and its stand-in until Stripe is connected (`src/lib/payments.ts` picks it). Pages ask `payments().standIn` to offer "Simulate payment" |
| `src/actions/index.ts` | Astro Actions, one per form (ADR 0006): a schema for the fields, then one use case. Returns `{ to?, notice? }` |
| `src/actions/fields.ts` | Schema fields that read posted values (`text`, `optional`, `richText`, `required`, `pounds`, `date`, `optionalDate`, `choice`, `id`), each refusing with a sentence for the Florist. Tested in `fields.test.ts` |
| `src/middleware.ts` | Runs a posted form's action, then redirects (post, then redirect, then get) with `?notice=` or `?error=` |
| `src/lib/format.ts` | Display only: `money(pence)`, dates, labels |
| `src/lib/rich-text.ts` | Rich text (notes, section descriptions): `cleanRichText` on the way in, `richTextHtml` to show it. Only p, br, bold, italic, lists and links survive |
| `src/components/app/ItemBox.astro` | The box around each of a record's repeated items (Meetings, Invoices, Time off, the day's own details, proposal Options and Fees) |
| `src/pages/**` | Load the book with `loadBook(store())`, call core, render. Forms post to an action: `<form method="post" action={actions.area.name}>` |
| `src/insights/` | Insights, a separate context (ADR 0004): it reads the book through core, and nothing outside it reads its Snapshots. Its own rules and tests live here, not in `src/core` |

## Test-first in core

Work one behaviour at a time:

1. Add one `it(...)` to `src/core/<area>.test.ts`, named the way the Florist would say it ("is unpaid once sent, and overdue once the due date has passed").
2. Run `npx vitest run src/core/<area>.test.ts` and watch it go **red** for the reason you expect.
3. Write the least code that turns it green. Then take the next behaviour.

Expected values are literals from a worked example (`toBe(120050)`, `"2030-05-15"`). Never compute them the way the code does. Pin every date and pass `today` in. Core has nothing to mock. A use case in `src/app` is tested on `memoryStore()`, never with mocks. The pages have no unit tests: anything that only shows up through a page is proven by a spec (the `bdd-specs` skill).

## Forms and autosave

A form posts to an Astro Action. Add it to `src/actions/index.ts` with `formAction(schema, run)`: the schema reads the fields with `src/actions/fields.ts`, and `run` calls one use case with `store()` and returns where to go and what to say. On the page:

```astro
<form method="post" action={actions.weddings.archive}><input type="hidden" name="weddingId" value={id} />…</form>
```

Hidden fields name the record (`weddingId`, `enquiryId`, `clientId`…). A second button in the same form uses `formAction={actions.x.y.toString()}`. Forms with numbered rows (the proposal editor, and the day's own details) use `rawFormAction` and read the raw `FormData` with a tested reader (`proposal-form.ts`, `readCustomDetails` in core).

After a key action (proposal sent, deposit paid, final balance paid), the use case returns core's `stagePrompt(...)` and the action redirects to the Wedding with `?prompt=<stage>&after=<action>`. The page asks "Move to …?" and `weddings.answerPrompt` logs the answer in `stage_prompts`. Nothing moves a Wedding on by itself: record first, automate once patterns show.

For autosave, follow the proposal editor (`src/pages/proposals/[id].astro`). The browser waits about 800 ms after typing stops, then calls the `proposals.autosave` action with the whole form. It runs the same `save()` as the normal post and returns the figures, computed by core and already formatted on the server; a refusal comes back as `error.message`. The script only copies that text into the page.

## Adding a field end to end

For a worked example, run `git show --stat 6ef1e9f` ("Venues autofill as you type; jobs get a budget and notes; weekly Insights"): Venue and Budget go through the glossary, schema, migration `0004`, core (`venue.ts`), data, a component (`VenueField.astro`), the seed and the specs. It predates the weddings-only cut (ADR 0007), so its Jobs are Weddings now.

1. **Glossary**: if the field is a new concept, add it to `CONTEXT.md` (the `domain-language` skill).
2. **Schema**: edit `src/db/schema.ts`. For a new table, also add it to `clearAll()` in `src/lib/seed.ts`. Otherwise `Given the studio book is empty` leaves its rows behind.
3. **Migration**: run `npx drizzle-kit generate --name <snake_case_name>`, then read the new `migrations/NNNN_<name>.sql` line by line:
   - A plain `ALTER TABLE ... ADD` is fine as generated.
   - A table rebuild (`__new_<table>`, then `INSERT INTO ... SELECT`) can be broken: drizzle-kit may select the new column from the old table, which doesn't have it. Replace that column with a literal value, as `0001` does with `'video'` for `mode`. Keep the `PRAGMA foreign_keys=OFF/ON` lines around the rebuild.
   - To backfill existing rows, add `UPDATE` / `INSERT` statements under a `-- Data:` comment. Every statement except the last ends in `--> statement-breakpoint`.
   - Commit the generated `migrations/meta/` snapshot and `_journal.json` with it.
   - Run `npm run db:migrate:local` to check the migration applies.

   **A migration that is already merged to `staging` is frozen.** Staging and live D1 record migrations by file name, so edits to such a file never run there. Fix it with a new migration. You may edit or regenerate a migration only while it is still unmerged on your own branch.
4. **Core**: add a function and its test for every rule the field brings (parsing, labels, its effect on the calendar or billing).
5. **Action**: read the field in the action's schema. If the fields in `src/actions/fields.ts` aren't enough, add one there with a test case.
6. **Use case**: `src/app` needs changes only when the write has a rule or touches another table. Test it on `memoryStore()`.
7. **Page**: add the input and render the core result.
8. **Seed**: add the field to the sample data in `src/lib/seed.ts` when staging should show it.
9. **Spec**: add a scenario (the `bdd-specs` skill). Then run `npm run check && npm test && npm run e2e`.
