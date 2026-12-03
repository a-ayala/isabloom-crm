/**
 * The notice and error a page shows from its address (?notice=, ?error=). Only when the Florist
 * got there from a page of the app itself, as after a form is saved: a link from anywhere else
 * could otherwise put any sentence it liked in the app's own banners.
 */
export function banners(url: URL, referer: string | null): { notice: string | null; error: string | null } {
  let fromHere = false;
  try {
    fromHere = !!referer && new URL(referer).origin === url.origin;
  } catch {
    fromHere = false;
  }
  if (!fromHere) return { notice: null, error: null };
  return { notice: url.searchParams.get("notice"), error: url.searchParams.get("error") };
}
