# Isabloom CRM

The back office for Isabloom, a one-person florist. It is an Astro (server) app on Cloudflare Workers, with D1 through Drizzle and the business rules in `src/core`.

- **One user**: this CRM is built for Verity and her business alone: one CRM, one user, her workflow, everything in one place. Never generalise a concept so others could use it; catering for other users makes the concepts too generic.
- **Scope**: weddings only, from Enquiry to done (ADR 0007). Contracts, events and one-off orders were cut and come back later as their own contexts.
- **Record first, automate later**: the app records what the Florist does and never moves, files or books anything by itself. Folders are drawers she files Couples into, not a pipeline (ADR 0009).

- **Language**: `CONTEXT.md` is the one glossary. Use its terms in code, page copy, specs and commits. Skill: `domain-language`.
- **Decisions**: `docs/adr/`. ADR 0003 governs most changes: the core computes every status and amount, and pages only display them. Skill: `core-first`.
- **Insights**: `src/insights` is a separate context (ADR 0004). It reads the book; nothing in the book reads it.
- **Specs**: plain-English end-to-end scenarios in `e2e/features`. Skill: `bdd-specs`.
- **Copy**: page text and error messages are short, plain British English sentences addressed to the Florist.

## Commands

```sh
npm run check   # astro check + tsc
npm test        # Vitest: src/**/*.test.ts
npm run e2e     # BDD specs; starts its own server on :4322
```

Run all three before calling a change done. CI runs them on every pull request.

## Branches

`main` is live and `staging` is the preview. Each has its own Worker and D1 database, and every push deploys and applies new migrations. Branch from `staging` and open the PR into `staging`. A release is a PR from `staging` into `main`. Migrations merged to `staging` are never edited; fix them with a new one. Commit messages are a plain sentence about the behaviour ("Venues autofill as you type; jobs get a budget and notes; weekly Insights").
