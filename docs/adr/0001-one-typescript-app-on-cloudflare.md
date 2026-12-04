# One TypeScript app on Cloudflare Workers with D1

The CRM is a single Astro (server mode) app with React islands, deployed to Cloudflare Workers, storing records in D1. Images and proposal designs stay in Canva; the CRM keeps only links to them, so there is no file storage (R2) for now. We chose one app over a separate frontend and backend because there is one user, so a split would add two deploys, cross-app auth and an API contract for no benefit. We chose TypeScript on Cloudflare over Laravel or Go so the CRM, the Astro marketing site and the MCP servers share a language and a host.

## Consequences

Business rules live in `src/core`, a plain TypeScript module with no framework or database imports, so the web app, Stripe webhooks and MCP servers can all call the same logic, and the framework can change without rewriting them.

_Since ADR 0011, the CRM keeps files in R2 (Gallery photos and the PDFs it makes) and lays out proposal designs itself; ADR 0012 removed the Canva autofill._
