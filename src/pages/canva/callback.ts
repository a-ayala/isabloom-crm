import type { APIRoute } from "astro";
import { CANVA_CALLBACK_PATH, exchangeCode } from "@/adapters/canva-connect";
import { saveCanvaSignIn } from "@/app";
import { canva, canvaConfig, type CanvaOutcome } from "@/lib/canva";
import { faultSummary } from "@/lib/fault";
import { store } from "@/lib/store";

// Back to Settings with a fixed outcome, not a sentence: coming from canva.com, the address's
// own notice or error is hidden (src/lib/banner.ts), so Settings words each outcome itself.
const back = (outcome: CanvaOutcome) => new Response(null, { status: 303, headers: { location: `/settings?canva=${outcome}` } });

/** Canva sends the Florist back here: check the state, swap the code for a sign-in and keep it. */
export const GET: APIRoute = async ({ url, cookies }) => {
  const config = canvaConfig();
  const verifier = cookies.get("canva_verifier")?.value;
  const state = cookies.get("canva_state")?.value;
  cookies.delete("canva_verifier", { path: "/canva" });
  cookies.delete("canva_state", { path: "/canva" });
  const code = url.searchParams.get("code");
  const refused = url.searchParams.get("error");
  if (!config) return back("not_set_up");
  if (refused) {
    // Canva's reason, such as access_denied or invalid_scope: no secret in it.
    console.warn(`Canva connect: Canva sent back ${refused}: ${url.searchParams.get("error_description") ?? ""}`);
    return back("refused");
  }
  if (!code || !verifier || !state || url.searchParams.get("state") !== state) {
    console.warn(`Canva connect: callback didn't match (code ${!!code}, verifier cookie ${!!verifier}, state cookie ${!!state}, state matches ${url.searchParams.get("state") === state})`);
    return back("mismatch");
  }
  try {
    await saveCanvaSignIn(store(), canva(config), await exchangeCode(config, code, verifier, new URL(CANVA_CALLBACK_PATH, url).href));
  } catch (e) {
    console.error(`Canva connect: ${faultSummary(e)}`);
    return back("failed");
  }
  console.log("Canva connect: connected");
  return back("connected");
};
