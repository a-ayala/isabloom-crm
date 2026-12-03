import type { Canva, CanvaSignIn } from "@/app/canva";
import { refuse } from "@/core";

/**
 * Canva's Connect API behind the Canva port (docs/canva.md). The Worker signs in as the
 * account that owns the Brand template, with OAuth's code flow and PKCE, and calls Canva
 * with plain fetch.
 */
export interface CanvaConfig {
  clientId: string;
  clientSecret: string;
  /** Null until the template is published as a Brand template. */
  brandTemplateId: string | null;
}

const API = "https://api.canva.com/rest/v1";
const AUTHORIZE = "https://www.canva.com/api/oauth/authorize";
export const CANVA_SCOPES = ["brandtemplate:meta:read", "brandtemplate:content:read", "design:meta:read", "design:content:write"];
/** Where Canva sends the Florist back after she signs in. Registered in the Canva app for each address. */
export const CANVA_CALLBACK_PATH = "/canva/callback";

/** How long to wait for Canva to make the design: it usually takes a few seconds. */
const AUTOFILL_TRIES = 20;
const AUTOFILL_WAIT_MS = 1000;

/** The address that sends the Florist to Canva to sign in and allow the CRM. */
export function canvaAuthorizeUrl(config: CanvaConfig, redirectUri: string, codeChallenge: string, state: string): string {
  const q = new URLSearchParams({
    code_challenge: codeChallenge,
    code_challenge_method: "s256",
    scope: CANVA_SCOPES.join(" "),
    response_type: "code",
    client_id: config.clientId,
    state,
    redirect_uri: redirectUri,
  });
  return `${AUTHORIZE}?${q}`;
}

/** A PKCE pair: the verifier kept in a cookie, and the challenge sent to Canva. */
export async function pkcePair(): Promise<{ verifier: string; challenge: string }> {
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(64)));
  const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  return { verifier, challenge };
}

export const randomState = () => base64url(crypto.getRandomValues(new Uint8Array(32)));

export { seal as sealCanvaToken, unseal as unsealCanvaToken };

/** Swap the code Canva sent back for a sign-in. */
export function exchangeCode(config: CanvaConfig, code: string, verifier: string, redirectUri: string): Promise<CanvaSignIn> {
  return token(config, { grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: redirectUri });
}

export const canvaConnect = (config: CanvaConfig): Canva => {
  const template = () => config.brandTemplateId ?? refuse("Canva is connected, but the Brand template isn't set yet (CANVA_BRAND_TEMPLATE_ID).");
  return {
  renew: (refreshToken) => token(config, { grant_type: "refresh_token", refresh_token: refreshToken }),

  async templateFields(accessToken) {
    const body = await call<{ dataset?: Record<string, unknown> }>(accessToken, `/brand-templates/${encodeURIComponent(template())}/dataset`);
    return Object.keys(body.dataset ?? {});
  },

  async autofill(accessToken, title, fields) {
    const data = Object.fromEntries(Object.entries(fields).map(([k, text]) => [k, { type: "text", text }]));
    let { job } = await call<{ job: AutofillJob }>(accessToken, "/autofills", { brand_template_id: template(), title, data });
    for (let i = 0; job.status === "in_progress" && i < AUTOFILL_TRIES; i++) {
      await new Promise((r) => setTimeout(r, AUTOFILL_WAIT_MS));
      ({ job } = await call<{ job: AutofillJob }>(accessToken, `/autofills/${encodeURIComponent(job.id)}`));
    }
    if (job.status === "in_progress") refuse("Canva is still making the design. Look in Canva in a minute, then paste its link.");
    if (job.status !== "success" || !job.result?.design?.url) throw new Error(`Canva autofill failed: ${JSON.stringify(job.error ?? job.status)}`);
    return job.result.design.url;
  },

  async revoke(refreshToken) {
    const res = await fetch(`${API}/oauth/revoke`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", authorization: basicAuth(config) },
      body: new URLSearchParams({ token: refreshToken }),
    });
    if (!res.ok) throw new Error(`Canva revoke failed: ${res.status}`);
  },

  seal: (token) => seal(config.clientSecret, token),
  unseal: (sealed) => unseal(config.clientSecret, sealed),
  };
};

/**
 * Tokens are stored encrypted (AES-GCM), with a key derived from the app's client secret, so a
 * copy of the database (an export or a backup) holds nothing usable on its own. A new client
 * secret makes the old tokens unreadable, and Canva is simply connected again.
 */
const SEALED = "v1.";

async function sealKey(clientSecret: string): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clientSecret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("isabloom-crm"), info: new TextEncoder().encode("canva-token") },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function seal(clientSecret: string, token: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await sealKey(clientSecret), new TextEncoder().encode(token)));
  return `${SEALED}${base64url(iv)}.${base64url(data)}`;
}

async function unseal(clientSecret: string, sealed: string): Promise<string | null> {
  const [iv, data] = sealed.startsWith(SEALED) ? sealed.slice(SEALED.length).split(".") : [];
  if (!iv || !data) return null;
  try {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64url(iv) }, await sealKey(clientSecret), fromBase64url(data));
    return new TextDecoder().decode(plain);
  } catch {
    return null;
  }
}

function fromBase64url(s: string): Uint8Array<ArrayBuffer> {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

const basicAuth = (config: CanvaConfig) => `Basic ${btoa(`${config.clientId}:${config.clientSecret}`)}`;

interface AutofillJob {
  id: string;
  status: "in_progress" | "success" | "failed";
  result?: { design?: { url?: string } };
  error?: unknown;
}

async function token(config: CanvaConfig, form: Record<string, string>): Promise<CanvaSignIn> {
  const res = await fetch(`${API}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded", authorization: basicAuth(config) },
    body: new URLSearchParams(form),
  });
  // A sign-in Canva no longer accepts (revoked, or a refresh token used twice) needs connecting again.
  if (!res.ok) {
    // Canva's error code and description, never a token: enough to tell a bad secret from a used refresh token.
    const why = await res.text().then((t) => t.slice(0, 300), () => "");
    console.warn(`Canva token request (${form.grant_type}) refused: ${res.status} ${why}`);
    if (form.grant_type === "refresh_token" && (res.status === 400 || res.status === 401)) refuse("Canva's sign-in has run out. Connect Canva again in Settings.");
    throw new Error(`Canva token request failed: ${res.status}`);
  }
  const body = (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
  return { accessToken: body.access_token, refreshToken: body.refresh_token, expiresAt: Date.now() + body.expires_in * 1000 };
}

async function call<T>(accessToken: string, path: string, json?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: json ? "POST" : "GET",
    headers: { authorization: `Bearer ${accessToken}`, ...(json ? { "content-type": "application/json" } : {}) },
    ...(json ? { body: JSON.stringify(json) } : {}),
  });
  if (res.status === 401) refuse("Canva's sign-in has run out. Connect Canva again in Settings.");
  if (res.status === 403) refuse("Canva won't let this account use the template. Check it is a Brand template on a Pro plan.");
  if (res.status === 404) refuse("Canva can't find the Brand template. Check its ID in the Worker's settings.");
  if (!res.ok) throw new Error(`Canva ${path} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as T;
}

function base64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
