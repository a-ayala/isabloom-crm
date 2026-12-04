import { env } from "cloudflare:workers";
import { defineMiddleware } from "astro:middleware";
import { getActionContext, isInputError, type ActionError } from "astro:actions";
import type { APIContext } from "astro";
import { FAULT_MESSAGE, type Outcome } from "@/actions/run";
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
  // AUTH_MODE=open turns sign-in off, on staging only (test data). Live always checks Access.
  const open = isOpenMode({ authMode: vars["AUTH_MODE"], environment: vars["ENVIRONMENT"] });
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
  const response = (await formAction(context)) ?? (await next());
  // Pages are never cached; a route that is safe to keep (a Gallery photo) says so itself.
  if (!response.headers.has("cache-control")) response.headers.set("cache-control", "private, no-store");
  // Only the CRM itself may frame its pages: the proposal editor previews the Proposal pages.
  response.headers.set("x-frame-options", "SAMEORIGIN");
  response.headers.set("referrer-policy", "same-origin");
  response.headers.set("x-content-type-options", "nosniff");
  return response;
});

/**
 * A form posted to an Astro Action: run it, then redirect (post, then redirect, then get) to
 * the page it names, or back to the form's page, with its notice or error in the address.
 */
async function formAction(context: APIContext): Promise<Response | null> {
  const { action } = getActionContext(context);
  if (action?.calledFrom !== "form") return null;
  const result = await action.handler();
  const to = new URL(result.error ? backTo(context) : ((result.data as Outcome | undefined)?.to ?? backTo(context)), context.url);
  to.searchParams.delete("error");
  to.searchParams.delete("notice");
  if (result.error) to.searchParams.set("error", messageOf(result.error));
  else if ((result.data as Outcome | undefined)?.notice) to.searchParams.set("notice", (result.data as Outcome).notice!);
  return new Response(null, { status: 303, headers: { location: to.pathname + to.search } });
}

/** The page the form was on, with its filters: the Referer when it is this site, else the posted path. */
function backTo(context: APIContext): string {
  const referer = context.request.headers.get("referer");
  if (referer) {
    const from = new URL(referer);
    if (from.origin === context.url.origin) return from.pathname + from.search;
  }
  return context.url.pathname;
}

/** A field's own sentence when the form was refused before the use case ran, else the use case's. */
function messageOf(error: ActionError): string {
  if (isInputError(error)) return error.issues[0]?.message || FAULT_MESSAGE;
  return error.message || FAULT_MESSAGE;
}
