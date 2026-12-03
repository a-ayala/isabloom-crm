import { canvaCopy, canvaDesignTitle, canvaSignInFresh, checkCanvaCopy, refuse, templateFieldsOnly } from "@/core";
import type { Store } from "./store";

/** A Canva sign-in: Canva's access token, the single-use token that renews it, and when it runs out. */
export interface CanvaSignIn {
  accessToken: string;
  refreshToken: string;
  /** Milliseconds since 1970. */
  expiresAt: number;
}

/**
 * The Canva port: what the use cases need from Canva's Connect API. The adapter in
 * src/adapters/canva-connect.ts calls Canva; tests use a stand-in.
 */
export interface Canva {
  /** Swap the refresh token for a new sign-in. Canva's refresh tokens work once only. */
  renew(refreshToken: string): Promise<CanvaSignIn>;
  /** The names of the Brand template's data fields. */
  templateFields(accessToken: string): Promise<string[]>;
  /** Make a new design from the Brand template with these fields filled; returns its link. */
  autofill(accessToken: string, title: string, fields: Record<string, string>): Promise<string>;
  /** Withdraw the CRM's access at Canva: revoking the refresh token revokes every token made from it. */
  revoke(refreshToken: string): Promise<void>;
  /** Encrypt a token before it is stored, and decrypt it after; a token that can't be decrypted is null. */
  seal(token: string): Promise<string>;
  unseal(sealed: string): Promise<string | null>;
}

// The sign-in is kept in the settings table under these keys, its tokens encrypted. It is never shown on a page.
const KEYS = { accessToken: "canva_access_token", refreshToken: "canva_refresh_token", expiresAt: "canva_expires_at" } as const;

/** Keep the sign-in Canva gave after the Florist connected, or after a renewal. */
export async function saveCanvaSignIn(store: Store, canva: Canva, s: CanvaSignIn) {
  await store.commit([
    { upsert: "settings", row: { key: KEYS.accessToken, value: await canva.seal(s.accessToken) }, on: "key" },
    { upsert: "settings", row: { key: KEYS.refreshToken, value: await canva.seal(s.refreshToken) }, on: "key" },
    { upsert: "settings", row: { key: KEYS.expiresAt, value: String(s.expiresAt) }, on: "key" },
  ]);
}

/** Whether a Canva sign-in is kept, without reading its tokens. */
export async function canvaConnected(store: Store): Promise<boolean> {
  return (await store.find("settings", { key: KEYS.refreshToken })).length > 0;
}

/** The kept sign-in, or null before the Florist has connected Canva (or once it can't be read). */
export async function canvaSignIn(store: Store, canva: Canva): Promise<CanvaSignIn | null> {
  const rows = await store.find("settings", { key: Object.values(KEYS) });
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const sealedAccess = get(KEYS.accessToken);
  const sealedRefresh = get(KEYS.refreshToken);
  if (!sealedAccess || !sealedRefresh) return null;
  const accessToken = await canva.unseal(sealedAccess);
  const refreshToken = await canva.unseal(sealedRefresh);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken, expiresAt: Number(get(KEYS.expiresAt) ?? 0) };
}

/** Disconnect Canva: withdraw access at Canva if it can, and forget the sign-in either way. */
export async function disconnectCanva(store: Store, canva: Canva) {
  const signIn = await canvaSignIn(store, canva);
  if (signIn) {
    try {
      await canva.revoke(signIn.refreshToken);
    } catch {
      // Forgetting it here still stops the CRM using it; Canva's own settings can remove the app too.
    }
  }
  await store.commit([{ delete: "settings", where: { key: Object.values(KEYS) } }]);
}

/** An access token that works now, renewing the sign-in first (and keeping the new one) when it is about to run out. */
async function accessToken(store: Store, canva: Canva, now: number): Promise<string> {
  const signIn = (await canvaSignIn(store, canva)) ?? refuse("Connect Canva in Settings first.");
  if (canvaSignInFresh(signIn.expiresAt, now)) return signIn.accessToken;
  let renewed: CanvaSignIn;
  try {
    renewed = await canva.renew(signIn.refreshToken);
  } catch (e) {
    // Two requests can renew at once, and a refresh token works only once: if the other one won, use its sign-in.
    const latest = await canvaSignIn(store, canva);
    if (latest && latest.refreshToken !== signIn.refreshToken && canvaSignInFresh(latest.expiresAt, now)) return latest.accessToken;
    throw e;
  }
  // Saved before it is used: the old refresh token no longer works.
  await saveCanvaSignIn(store, canva, renewed);
  return renewed.accessToken;
}

/**
 * Make the Canva copy: a new design from her Brand template, filled from the Proposal as it
 * stands, whose link is kept on the Proposal. Sections that didn't fit are named back.
 */
export async function makeCanvaCopy(store: Store, canva: Canva, proposalId: string, now = Date.now()) {
  const [proposal] = await store.find("proposals", { id: proposalId });
  if (!proposal) refuse("That proposal is archived or no longer exists.");
  checkCanvaCopy(proposal.canvaUrl);
  const token = await accessToken(store, canva, now);
  const { fields, leftOut } = canvaCopy(proposal);
  const known = await canva.templateFields(token);
  if (!known.length) refuse("The Canva template has no data fields yet. Connect its text boxes to the field names first.");
  const url = await canva.autofill(token, canvaDesignTitle(proposal.names, proposal.date), templateFieldsOnly(fields, known));
  await store.commit([{ update: "proposals", where: { id: proposalId }, set: { canvaUrl: url } }]);
  return { url, leftOut };
}
