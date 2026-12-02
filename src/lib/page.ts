import type { AstroGlobal } from "astro";

/**
 * Runs a form post and redirects (post/redirect/get). The handler returns where to go
 * and an optional notice; a thrown error comes back to the same page as a message.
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
    to.searchParams.set("error", e instanceof Error ? e.message : "Something went wrong.");
    return Astro.redirect(to.pathname + to.search, 303);
  }
}

export class UserError extends Error {}
export const fail = (message: string): never => {
  throw new UserError(message);
};
