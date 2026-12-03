import type { APIRoute } from "astro";
import { CANVA_CALLBACK_PATH, exchangeCode } from "@/adapters/canva-connect";
import { saveCanvaSignIn } from "@/app";
import { Refusal } from "@/core";
import { canva, canvaConfig } from "@/lib/canva";
import { faultSummary } from "@/lib/fault";
import { store } from "@/lib/store";

const back = (q: string) => new Response(null, { status: 303, headers: { location: `/settings?${q}` } });

/** Canva sends the Florist back here: check the state, swap the code for a sign-in and keep it. */
export const GET: APIRoute = async ({ url, cookies }) => {
  const config = canvaConfig();
  const verifier = cookies.get("canva_verifier")?.value;
  const state = cookies.get("canva_state")?.value;
  cookies.delete("canva_verifier", { path: "/canva" });
  cookies.delete("canva_state", { path: "/canva" });
  const code = url.searchParams.get("code");
  if (!config) return back("error=Canva+isn%27t+set+up+on+this+site+yet.");
  if (url.searchParams.get("error")) return back("error=Canva+wasn%27t+connected.");
  if (!code || !verifier || !state || url.searchParams.get("state") !== state) return back("error=That+Canva+sign-in+didn%27t+match.+Try+Connect+Canva+again.");
  try {
    await saveCanvaSignIn(store(), canva(config), await exchangeCode(config, code, verifier, new URL(CANVA_CALLBACK_PATH, url).href));
  } catch (e) {
    if (e instanceof Refusal) return back(`error=${encodeURIComponent(e.message)}`);
    console.error(faultSummary(e));
    return back("error=Something+went+wrong+connecting+Canva.");
  }
  return back("notice=Canva+is+connected.");
};
