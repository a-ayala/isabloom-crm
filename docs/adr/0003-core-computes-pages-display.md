# The core computes every status and amount; pages only display

Every status, total and suggestion the Florist sees (wedding stages and Lost, invoice Unpaid and Overdue, proposal totals and deposit, what to invoice next, dashboard figures, which weddings a list filter shows) is worked out by plain functions in `src/core` and tested there. Astro pages and components call those functions and render the result. They never compare dates, add up money or decide which buttons a record allows. The browser holds no business rules either: the proposal editor posts the whole form to one server handler (now the `proposals.autosave` action, ADR 0006), debounced, and shows the totals the server returns.

We chose this over computing in the page or in browser script because the rules then live in one place, are covered by fast unit tests, and cannot drift between the dashboard, the lists and the detail pages. Overdue stays a calculated state (sent and past its due date), never stored.

## Consequences

A new screen that needs a number or a status adds a function to `src/core` first. Behaviour that only shows up through the pages (autosave, calendar, filters) is covered by the plain-English end-to-end specs in `e2e/features`, written with playwright-bdd, which run on every pull request alongside the unit tests.
