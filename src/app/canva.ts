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
}

// The sign-in is kept in the settings table, under these keys. It is never shown on a page.
const KEYS = { accessToken: "canva_access_token", refreshToken: "canva_refresh_token", expiresAt: "canva_expires_at" } as const;

/** Keep the sign-in Canva gave after the Florist connected, or after a renewal. */
export async function saveCanvaSignIn(store: Store, s: CanvaSignIn) {
  await store.commit([
    { upsert: "settings", row: { key: KEYS.accessToken, value: s.accessToken }, on: "key" },
    { upsert: "settings", row: { key: KEYS.refreshToken, value: s.refreshToken }, on: "key" },
    { upsert: "settings", row: { key: KEYS.expiresAt, value: String(s.expiresAt) }, on: "key" },
  ]);
}

/** The kept sign-in, or null before the Florist has connected Canva. */
export async function canvaSignIn(store: Store): Promise<CanvaSignIn | null> {
  const rows = await store.find("settings", { key: Object.values(KEYS) });
  const get = (k: string) => rows.find((r) => r.key === k)?.value;
  const accessToken = get(KEYS.accessToken);
  const refreshToken = get(KEYS.refreshToken);
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken, expiresAt: Number(get(KEYS.expiresAt) ?? 0) };
}

/** An access token that works now, renewing the sign-in first (and keeping the new one) when it is about to run out. */
async function accessToken(store: Store, canva: Canva, now: number): Promise<string> {
  const signIn = (await canvaSignIn(store)) ?? refuse("Connect Canva in Settings first.");
  if (canvaSignInFresh(signIn.expiresAt, now)) return signIn.accessToken;
  const renewed = await canva.renew(signIn.refreshToken);
  // Saved before it is used: the old refresh token no longer works.
  await saveCanvaSignIn(store, renewed);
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
