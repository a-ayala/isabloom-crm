# Isabloom CRM

Back office for Isabloom, built for one Florist and her wedding work: enquiries, weddings, meetings, proposals, invoices and the calendar. See [CONTEXT.md](./CONTEXT.md) for the domain language and [docs/adr](./docs/adr) for key decisions.

## Stack

Astro (server mode) with React and shadcn/ui, Tailwind CSS, deployed to Cloudflare Workers. Data lives in D1 through Drizzle ORM. Sign-in is Cloudflare Zero Trust Access, verified again by the app on every request.

## Layout

- `src/core`: business rules in plain TypeScript (stages and prompts, meetings, money, the calendar, the dashboard). No framework or database imports. Tested with Vitest.
- `src/db/schema.ts`: D1 schema. Migrations are generated into `migrations/`.
- `src/app`: the use cases. Each reads through the `Store` port, asks `src/core`, and commits its changes in one go. `loadBook()` loads the whole book. Tested in Vitest on the in-memory store ([ADR 0006](./docs/adr/0006-actions-at-the-edge-ports-around-the-core.md)).
- `src/actions`: Astro Actions, one per form. Each checks the posted fields with a schema and calls a use case; `src/middleware.ts` redirects back with the notice or error.
- `src/adapters`: the `Store` on D1 through Drizzle (`d1.ts`), in memory for tests (`memory.ts`), and the stand-in for Stripe (`stand-in-stripe.ts`) behind the `Payments` port in `src/app/payments.ts`.
- `src/lib/access.ts`: the Cloudflare Access token check used by `src/middleware.ts`.
- `src/insights`: Insights, a separate context that gathers weekly Snapshots of booked weddings ([ADR 0004](./docs/adr/0004-insights-is-its-own-context.md)).
- `src/worker.ts`: the Worker entry. It hands requests to Astro and runs the weekly Insights cron.
- `src/pages`, `src/layouts`, `src/components/app` (the app's own components), `src/components/ui` (shadcn/ui): the web app.
- `e2e/`: plain-English specs. Features in `e2e/features`, their steps in `e2e/steps`, and `e2e/serve.mjs`, which starts the test server on :4322.

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # local sign-in bypass, dev only
npm run db:migrate:local
npm run dev
npm test
npm run check
npm run e2e        # end-to-end specs in e2e/features (Given/When/Then)
```

The end-to-end specs start their own dev server on port 4322 with a separate local database in `.wrangler/e2e`, so they don't touch your dev data. Run one feature with `npx bddgen && npx playwright test weddings`.

## Deploying

There are two branches and two Workers, each with its own D1 database:

| Branch | Worker | D1 | URL | Purpose |
| --- | --- | --- | --- | --- |
| `staging` | `isabloom-crm-staging` | `isabloom-crm-staging` | https://isabloom-crm-staging.aidanayala.dev/ | Preview. Feature branches merge here first. |
| `main` | `isabloom-crm` | `isabloom-crm` | https://isabloom-crm.aidanayala.dev/ | Live. Released by merging `staging` into `main`. |

The flow is: feature branch → PR into `staging` → check the staging URL → PR `staging` into `main`.

Each URL is a Workers Custom Domain declared under `routes` in `wrangler.jsonc` (the staging one under `env.staging`), so every deploy keeps it attached. The `workers.dev` addresses are off (`workers_dev: false`), so the app is only reachable through the custom domains and the Access application in front of them.

Cloudflare Workers Builds deploys each Worker from its own branch on every push.

Live Worker (`isabloom-crm`):

- Production branch: `main`
- Build command: `npm run build`
- Deploy command: `npm run deploy:live`
- Non-production branch builds: off. They would upload preview versions bound to the live database.

Staging Worker (`isabloom-crm-staging`):

- Production branch: `staging`
- Build command: `npm run build:staging` (the Cloudflare adapter picks the environment at build time, through `CLOUDFLARE_ENV`)
- Deploy command: `npm run deploy:staging`
- Non-production branch builds: off.

Staging setup (once):

1. Create the D1 database: **Storage & Databases > D1 > Create**, named `isabloom-crm-staging`. Its ID is in `env.staging` in `wrangler.jsonc` (find it on the database's page, or with `npx wrangler d1 list`).
2. Create the Worker: **Workers & Pages > Create > Import a repository**, pick `a-ayala/isabloom-crm`, name it `isabloom-crm-staging`, and use the staging settings above.
3. Set its variables under **Settings > Variables and Secrets**, as for the live Worker (and `AUTH_MODE` = `open` if you want sign-in off on staging).
4. Load sample data from the staging Settings page.

Both deploy commands (`scripts/deploy.mjs`) build for their own Worker again, whatever the build command did, check that the build is bound to that Worker's own database (and stop if not), apply any new D1 migrations to it, then deploy. Its build token needs D1 Edit access. Without it, apply migrations by hand: paste the migration SQL into **D1 > isabloom-crm > Console**, then record it with `INSERT INTO d1_migrations (name) VALUES ('<file name>');`.

Open mode (staging only, test data): set `AUTH_MODE` to `open` under the staging Worker's Variables and Secrets. Sign-in is skipped there and every page shows a warning banner. Remove the variable to turn sign-in back on. Live ignores it and always checks Access, so live needs its Access application and `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ALLOWED_EMAILS` set before a release that carries this. Sample data is offered only on staging (`ENVIRONMENT` = `staging`) and in local development, whatever `AUTH_MODE` says.

Sign-in setup (once):

1. Put the Worker behind a Zero Trust Access application that allows only the owner's email. The application's domain must be the Worker's custom domain (`isabloom-crm.aidanayala.dev`, or `isabloom-crm-staging.aidanayala.dev` for staging); each Worker needs its own application, or one application listing both domains.
2. Set `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` (the application's AUD tag) and `ALLOWED_EMAILS` under the Worker's Variables and Secrets. Until all three are set, every request gets a 403. `keep_vars` in `wrangler.jsonc` stops deploys from clearing them.

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new migration.
