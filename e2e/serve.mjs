// Starts the app for the end-to-end tests: a fresh local database of its own, sign-in
// bypassed for local development only, on port 4322.
import { spawn, execFileSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";

const STATE = ".wrangler/e2e";
rmSync(STATE, { recursive: true, force: true });
// The dev-only sign-in bypass is read from .dev.vars and never applies to a production build.
if (!existsSync(".dev.vars")) writeFileSync(".dev.vars", "ACCESS_DEV_BYPASS_EMAIL=e2e@example.com\n");
execFileSync("npx", ["wrangler", "d1", "migrations", "apply", "isabloom-crm", "--local", "--persist-to", STATE], { stdio: "inherit" });
// --ignore-lock keeps the server in the foreground and lets it run beside a dev server.
const app = spawn("npx", ["astro", "dev", "--port", "4322", "--ignore-lock"], { stdio: "inherit", env: { ...process.env, E2E_STATE: STATE } });
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { app.kill(sig); process.exit(0); });
app.on("exit", (code) => process.exit(code ?? 0));
