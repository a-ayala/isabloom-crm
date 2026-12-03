# Astro Actions at the edge, ports around the core

The backend stays on Astro and Cloudflare Workers, and borrows two tried patterns instead of adding a framework.

**Ports and adapters.** The use cases in `src/app` (convert an Enquiry, record a payment, archive a Client) read and write through one port, the `Store` in `src/app/store.ts`. A use case finds the rows it needs, asks `src/core` for the answer, then commits every change in one go, which D1 runs as a single batch. Two adapters fill the port: `src/adapters/d1.ts` (Drizzle on D1) for the app, and `src/adapters/memory.ts` for Vitest. The memory store reads the same Drizzle schema, so new rows get the same defaults and unique values are refused the same way. Use cases are now tested without a database.

**Astro Actions.** Form posts go to Astro Actions (`src/actions`), which check the posted fields with a schema, call a use case, and turn a `Refusal` into the error the page shows. Middleware keeps post, then redirect, then get, with the notice or error in the address as before.

We chose this over Hono, Effect, tRPC, NestJS and AdonisJS (compared in the "Backend frameworks compared" doc). The app is server-rendered forms, which Astro already handles, so a second router would add little. Effect would change how the core is written. NestJS and AdonisJS are built for long-running Node servers rather than Workers.

## Consequences

- `src/core` is unchanged and still imports nothing. The port lives with the use cases, because it names the tables' row types.
- The port is generic (find, load, commit) rather than one repository per table, so each adapter is one small file and a new table needs no adapter code.
- A use case never writes halfway: it works out its changes first and commits them together.
- Insights keeps its own reads and writes (ADR 0004).
- If Isabloom needs a public API, webhooks or a second client, Hono can sit beside Astro on the same Worker and call the same use cases.
