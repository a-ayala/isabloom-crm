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

1. Create the Worker from this repo in Cloudflare and keep the D1 binding `DB` pointing at `isabloom-crm`.
2. Run `npm run db:migrate:remote` after each new migration.
3. Put the Worker behind a Zero Trust Access application that allows only the owner's email.
4. Set `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` (the application's AUD tag) and `ALLOWED_EMAILS` in the Worker's variables. Until all three are set, every request gets a 403.

After changing `src/db/schema.ts`, run `npm run db:generate` and commit the new migration.
