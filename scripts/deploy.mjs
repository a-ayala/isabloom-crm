// Builds, migrates and deploys one Worker: `node scripts/deploy.mjs live` or `... staging`.
// Add --check-only to build and check without touching Cloudflare.
// It always builds for the Worker it deploys, whatever build command ran before it, and refuses
// to deploy if the built config names the other Worker's database. So staging can never be
// deployed bound to the live database, or the other way round.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const TARGETS = {
  live: { worker: "isabloom-crm", database: "isabloom-crm", env: [] },
  staging: { worker: "isabloom-crm-staging", database: "isabloom-crm-staging", env: ["--env", "staging"] },
};
const name = process.argv[2];
const target = TARGETS[name];
if (!target) {
  console.error(`Usage: node scripts/deploy.mjs ${Object.keys(TARGETS).join("|")}`);
  process.exit(1);
}

const checkOnly = process.argv.includes("--check-only");

const run = (cmd, args, env = process.env) => {
  console.log(`\n> ${cmd} ${args.join(" ")}`);
  execFileSync(cmd, args, { stdio: "inherit", env });
};

// Staging builds with CLOUDFLARE_ENV=staging; live builds with it unset, even if the dashboard set it.
const { CLOUDFLARE_ENV: _ignored, ...baseEnv } = process.env;
run("npx", ["astro", "build"], name === "staging" ? { ...baseEnv, CLOUDFLARE_ENV: "staging" } : baseEnv);

const built = JSON.parse(readFileSync("dist/server/wrangler.json", "utf8"));
const databases = (built.d1_databases ?? []).map((d) => d.database_name);
if (built.name !== target.worker || databases.length !== 1 || databases[0] !== target.database) {
  console.error(
    `Refusing to deploy: expected Worker ${target.worker} with database ${target.database}, ` +
      `but the build is for ${built.name} with ${databases.join(", ") || "no database"}.`,
  );
  process.exit(1);
}
console.log(`\nBuilt ${built.name} bound to ${databases[0]}.`);
if (checkOnly) process.exit(0);

run("npx", ["wrangler", "d1", "migrations", "apply", target.database, "--remote", ...target.env]);
run("npx", ["wrangler", "deploy", ...target.env]);
