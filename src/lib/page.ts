import type { AstroGlobal } from "astro";
import { Refusal, refuse } from "@/core";

/** What the Florist is told when something other than a rule's refusal goes wrong. */
export const FAULT_MESSAGE = "Something went wrong. Nothing was saved.";

/**
 * The message to show for a thrown error: a Refusal's own sentence, or a plain apology for
 * anything else (a database fault, a bug), which is logged instead of shown.
 */
export function messageFor(e: unknown): string {
  if (e instanceof Refusal) return e.message;
  console.error(e);
  return FAULT_MESSAGE;
}

/**
 * Runs a form post and redirects (post/redirect/get). The handler returns where to go
 * and an optional notice. A thrown Refusal comes back to the same page as its message;
 * any other error is logged and the Florist is told nothing was saved.
 */
export async function handlePost(
  Astro: AstroGlobal,
  handler: (form: FormData) => Promise<{ to?: string; notice?: string } | void>,
): Promise<Response | null> {
  if (Astro.request.method !== "POST") return null;
  const back = Astro.url.pathname + Astro.url.search;
  try {
    const form = await Astro.request.formData();
    const result = (await handler(form)) ?? {};
    const to = new URL(result.to ?? back, Astro.url);
    to.searchParams.delete("error");
    to.searchParams.delete("notice");
    if (result.notice) to.searchParams.set("notice", result.notice);
    return Astro.redirect(to.pathname + to.search, 303);
  } catch (e) {
    const to = new URL(back, Astro.url);
    to.searchParams.delete("notice");
    to.searchParams.set("error", messageFor(e));
    return Astro.redirect(to.pathname + to.search, 303);
  }
}

/** Refuse a post with a sentence for the Florist, such as "Pick a date." */
export function fail(message: string): never {
  return refuse(message);
}
