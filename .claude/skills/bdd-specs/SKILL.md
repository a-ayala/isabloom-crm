---
name: bdd-specs
description: Plain-English end-to-end specs (playwright-bdd) in e2e/features and e2e/steps. Use when a change shows up through the pages (form posts, autosave, the calendar, list filters, what a wedding page shows), when writing or running a scenario, or when a spec fails.
---

# BDD specs

A spec proves that a page **wires up** a rule. The rule itself is proven by the core unit tests (the `core-first` skill). Features are grouped by area: `enquiries`, `weddings` (stages and prompts), `meetings`, `the-day`, `proposals`, `invoices`, `archiving`, `time-off`, `getting-started`, `insights`. Put a new scenario in the feature it belongs to, and start a new `.feature` file only for a new area.

## Writing a scenario

- Write in the Florist's voice, first person, using glossary words: `When I move the wedding to "Booked"`, `Then the calendar shows "Check-in due: Ada & Ben wedding" on "2030-05-15"`. Selectors, URLs and button clicks go in the step code. Feature text says what the Florist does and sees.
- The feature title states the behaviour. Under it, two or three plain lines say why it matters.
- Each `Background` opens with `Given the studio book is empty`. That step clears every record through Settings, because all scenarios share one database. Next comes the Given that creates the record, for example `a wedding for "Ada & Ben" on "2030-06-15" at "Kew Gardens"` (an Enquiry converted into a Client and a Wedding titled "Ada & Ben wedding"), or `an enquiry from "Ada & Ben"`.
- **Dates are fixed**: use 2030 for anything upcoming, so Weddings stay ahead and Invoices stay un-Overdue whatever day the suite runs. Use 2020 when the past is the point, as `invoices.feature` does for Overdue. Never write "today" or relative dates.
- Use a data table for many fields at once (`I save the day with:`, `I add a section "..." with options:`).
- To prove something was saved, follow the change with `When I reload the page` and assert again.

## Steps

Reuse first. List every existing phrase with:

```sh
grep -hzoE '(Given|When|Then)\(\s*"[^"]+"' e2e/steps/*.ts | tr '\0' '\n'   # -z catches multi-line definitions
```

When you need a new step, add it to the area file in `e2e/steps/`, importing from `./fixtures`:

- `world` holds what the scenario remembers: `enquiryUrl`, `weddingUrl`, `clientName`, `title`. A Given that creates a record sets what it knows.
- Steps that act on a record, and Then steps, call `openWedding(page, world)` or `openEnquiry(page, world)` first, so each step works whatever page the previous one left open. `panel(page, "Details")` finds one of a page's panels by its heading.
- Post a form with `await submit(page, button)`, never a bare `click()`. It waits for the POST and the page it redirects to, then fails with the app's own banner text (`The app said: ...`), so a refusal from core surfaces right away. When the scenario expects a refusal, use `trySubmit(page, button)` in an `I try to ...` step and assert with `Then I'm told "..."`.
- Assert on the thing itself, not on text that happens to be nearby: an invoice's state is its badge, not the row (the row also has a "Void" button). After clicking a list filter, wait for its link to have `aria-current="page"` before reading the list.
- Calendar steps open the month of the date they check, and read the month grid, which shows at most four entries a day. Keep a scenario's days to four entries or fewer.
- Notes and descriptions are rich text editors (`textarea[data-rich]`, enhanced by `src/scripts/rich-text.ts`). Fill one with `getByLabel(...).fill()`, which reaches the editor, and check it with `toHaveText`, not `toHaveValue`.
- Find elements the way the Florist would: `getByRole`, `getByLabel`, or the form field's `#id`. Avoid CSS structure.
- Keep `{string}` parameters as the Florist would type them ("4,000", "09:30"). Parse them in the page under test, not in the step.

## Running

```sh
npm run e2e                                            # all features (bddgen, then playwright test)
npx bddgen && npx playwright test weddings --trace off # one feature, matched by file name
```

- The first time on a machine, run `npx playwright install chromium`.
- Playwright starts `node e2e/serve.mjs`: an Astro dev server on **:4322** with its own D1 state in `.wrangler/e2e`. It is wiped and migrated from scratch on every start, and it writes a dev-only sign-in bypass to `.dev.vars` if that file is missing. Your dev database is never touched.
- Locally, Playwright reuses a server that is already listening on :4322. After adding a migration, stop that server so the next run applies it.
- Scenarios run one at a time (`workers: 1`) because they share the database.
- Scenarios compile into `.features-gen/`, which is gitignored. Rerun `bddgen` after editing a `.feature` file.
- To debug a failure, drop `--trace off`. The trace is kept in `test-results/`; open it with `npx playwright show-trace <path>`.

## When a spec finds a bug

If the bug is in a rule (a wrong status, amount, date or filter), add a core unit test that goes **red** on the same bug and fix it in `src/core`. The spec stays as the wiring check, and the unit test pins the rule. If the bug is in the wiring (the page skipped core, read the wrong field, or showed the wrong value), the spec is the test. Fix the page.

Before you finish, run `npm run check && npm test && npm run e2e`. CI runs all three on every pull request into `staging` or `main`.
