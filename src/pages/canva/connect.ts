import type { APIRoute } from "astro";
import { CANVA_CALLBACK_PATH, canvaAuthorizeUrl, pkcePair, randomState } from "@/adapters/canva-connect";
import { canvaConfig } from "@/lib/canva";

/** "Connect Canva": send the Florist to Canva to sign in, keeping the PKCE verifier and state in short-lived cookies. */
export const GET: APIRoute = async ({ url, cookies, redirect }) => {
  const config = canvaConfig();
  if (!config) {
    console.warn("Canva connect: CANVA_CLIENT_ID or CANVA_CLIENT_SECRET isn't set");
    return redirect("/settings?canva=not_set_up", 303);
  }
  const { verifier, challenge } = await pkcePair();
  const state = randomState();
  const cookie = { path: "/canva", httpOnly: true, secure: url.protocol === "https:", sameSite: "lax" as const, maxAge: 600 };
  cookies.set("canva_verifier", verifier, cookie);
  cookies.set("canva_state", state, cookie);
  const redirectUri = new URL(CANVA_CALLBACK_PATH, url).href;
  console.log(`Canva connect: sending the Florist to Canva, coming back to ${redirectUri}`);
  return redirect(canvaAuthorizeUrl(config, redirectUri, challenge, state), 302);
};
