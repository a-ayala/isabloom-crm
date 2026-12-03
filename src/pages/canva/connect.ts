import type { APIRoute } from "astro";
import { CANVA_CALLBACK_PATH, canvaAuthorizeUrl, pkcePair, randomState } from "@/adapters/canva-connect";
import { canvaConfig } from "@/lib/canva";

/** "Connect Canva": send the Florist to Canva to sign in, keeping the PKCE verifier and state in short-lived cookies. */
export const GET: APIRoute = async ({ url, cookies, redirect, locals }) => {
  // With sign-in off (staging's open mode), anyone with the link could swap in their own Canva account.
  if (locals.openAccess) return redirect("/settings?error=Canva+can%27t+be+connected+while+sign-in+is+off.", 303);
  const config = canvaConfig();
  if (!config) return redirect("/settings?error=Canva+isn%27t+set+up+on+this+site+yet.", 303);
  const { verifier, challenge } = await pkcePair();
  const state = randomState();
  const cookie = { path: "/canva", httpOnly: true, secure: url.protocol === "https:", sameSite: "lax" as const, maxAge: 600 };
  cookies.set("canva_verifier", verifier, cookie);
  cookies.set("canva_state", state, cookie);
  return redirect(canvaAuthorizeUrl(config, new URL(CANVA_CALLBACK_PATH, url).href, challenge, state), 302);
};
