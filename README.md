# Isabloom CRM

Back office for Isabloom: clients, weddings, contracts, events, proposals, invoices and the calendar. See [CONTEXT.md](./CONTEXT.md) for the domain language and [docs/adr](./docs/adr) for key decisions.

## Stack

Astro (server mode) with React and shadcn/ui, Tailwind CSS, deployed to Cloudflare Workers. Data lives in D1 through Drizzle ORM. Sign-in is Cloudflare Zero Trust Access, verified again by the app on every request.

## Layout

- `src/core`: business rules in plain TypeScript (schedules, billing, revenue, pipelines). No framework or database imports. Tested with Vitest.
- `src/db/schema.ts`: D1 schema. Migrations are generated into `migrations/`.
- `src/lib/access.ts`: the Cloudflare Access token check used by `src/middleware.ts`.
- `src/pages`, `src/layouts`, `src/components/ui`: the web app.

## Local development

```sh
npm install
cp .dev.vars.example .dev.vars   # local sign-in bypass, dev only
npm run db:migrate:local
npm run dev
npm test
npm run check
```

## Deploying

Cloudflare Workers Builds deploys `main` on every push.

- Build command: `npm run build`
- Deploy command: `npx wrangler d1 migrations apply isabloom-crm --remote && npx wrangler deploy`

The deploy command applies any new D1 migrations before deploying. Its build token needs D1 Edit access. Without it, apply migrations by hand: paste the migration SQL into **D1 > isabloom-crm > Console**, then record it with `INSERT INTO d1_migrations (name) VALUES ('<file name>');`.

Open mode (early testing only): set `AUTH_MODE` to `open` under the Worker's Variables and Secrets. Sign-in is skipped and every page shows a red warning banner. Remove the variable to turn sign-in back on.

Sign-in setup (once):

1. Put the Worker behind a Zero Trust Access application that allows only the owner's email.
2. Set `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` (the application's AUD tag) and `ALLOWED_EMAILS` under the Worker's Variables and Secrets. Until all three are set, every request gets a 403. `keep_vars` in `wrangler.jsonc` stops deploys from clearing them.

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new migration.
