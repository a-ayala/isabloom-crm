import { env } from "cloudflare:workers";
import { defineMiddleware } from "astro:middleware";
import { createAccessVerifier, isOpenMode } from "@/lib/access";

const vars = env as unknown as Record<string, string | undefined>;

const verify = createAccessVerifier({
  teamDomain: vars["ACCESS_TEAM_DOMAIN"] ?? "",
  audience: vars["ACCESS_AUD"] ?? "",
  allowedEmails: vars["ALLOWED_EMAILS"] ?? "",
});

// Paths that outside services call, protected by their own signature check instead
// (e.g. the Stripe webhook). Each one also needs an Access bypass policy. None yet.
const SELF_VERIFIED_PATHS: readonly string[] = [];

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  if (SELF_VERIFIED_PATHS.some((p) => pathname === p)) return next();

  // Local development only: `import.meta.env.DEV` is false in every production build.
  const devEmail = import.meta.env.DEV ? vars["ACCESS_DEV_BYPASS_EMAIL"] : undefined;
  // AUTH_MODE=open turns sign-in off entirely, for early testing with sample data only.
  // It is honoured only on staging (ENVIRONMENT, from wrangler.jsonc) and in local development;
  // on live, or with anything else (including unset), the Access check stays on.
  const open = isOpenMode({ authMode: vars["AUTH_MODE"], environment: vars["ENVIRONMENT"], dev: import.meta.env.DEV });
  const identity = devEmail
    ? { email: devEmail }
    : open
      ? { email: "open-access" }
      : await verify(context.request);

  if (!identity) {
    return new Response("Forbidden", { status: 403, headers: { "cache-control": "no-store" } });
  }
  context.locals.user = identity;
  context.locals.openAccess = open;
  const response = await next();
  response.headers.set("cache-control", "private, no-store");
  response.headers.set("x-frame-options", "DENY");
  response.headers.set("referrer-policy", "same-origin");
  response.headers.set("x-content-type-options", "nosniff");
  return response;
});
