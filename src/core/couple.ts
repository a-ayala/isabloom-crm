import { refuse } from "./refusal";

/**
 * The Folders a Couple can be filed in (ADR 0009). They are drawers in a filing cabinet, not
 * steps: the Florist moves a Couple to any Folder whenever she likes, and nothing moves them
 * for her. Lost is a Folder like the others.
 */
export const FOLDERS = ["enquiring", "prospect", "booked", "done", "lost"] as const;
export type Folder = (typeof FOLDERS)[number];
export const isFolder = (s: string): s is Folder => (FOLDERS as readonly string[]).includes(s);

/** Where the couple first got in touch from. */
export const SOURCES = ["website", "instagram", "email", "referral", "other"] as const;
export type Source = (typeof SOURCES)[number];

/** Why a Couple's wedding did not go ahead with her. Always optional, and kept only while they are in Lost. */
export const LOST_REASONS = ["another_florist", "over_budget", "no_reply", "date_not_available", "wedding_cancelled", "other"] as const;
export type LostReason = (typeof LOST_REASONS)[number];

/** The fields the filing rules read. */
export interface FiledCouple {
  folder: Folder;
  lostReason: LostReason | null;
  lostNote: string | null;
}

export const isLost = (c: { folder: Folder }) => c.folder === "lost";

/** Whether the date is committed: filed in Booked or Done. */
export const isBooked = (c: { folder: Folder }) => c.folder === "booked" || c.folder === "done";

/**
 * File a Couple in a Folder. Any Folder, from any other. Moving to Lost can say why; moving
 * out of Lost forgets why.
 */
export function moveCouple<C extends FiledCouple>(c: C, folder: Folder, why: { reason: LostReason | null; note: string | null } = { reason: null, note: null }): C {
  if (!isFolder(folder)) refuse("That isn't a folder.");
  return folder === "lost" ? { ...c, folder, lostReason: why.reason, lostNote: why.note?.trim() || null } : { ...c, folder, lostReason: null, lostNote: null };
}
