import { refuse } from "./refusal";
import type { IsoDate } from "./dates";

/**
 * Where a Wedding is, and so the Folder it is filed in (ADR 0008). Every Wedding starts as an
 * Enquiry. Lost is an outcome kept beside the Stage, never a Stage.
 */
export const STAGES = ["enquiry", "consultation", "proposal", "booked", "done"] as const;
export type Stage = (typeof STAGES)[number];

/** Where the couple first got in touch from. */
export const SOURCES = ["website", "instagram", "email", "referral", "other"] as const;
export type Source = (typeof SOURCES)[number];

/** Why a Wedding did not go ahead, at whatever Stage. Always optional. */
export const LOST_REASONS = ["another_florist", "over_budget", "no_reply", "date_not_available", "wedding_cancelled", "other"] as const;
export type LostReason = (typeof LOST_REASONS)[number];

/** The fields the Stage rules read. */
export interface StagedWedding {
  stage: Stage;
  lostOn: IsoDate | null;
  lostReason: LostReason | null;
  lostNote: string | null;
}

export const isLost = (w: { lostOn: IsoDate | null }) => w.lostOn != null;

/** Set a Wedding's Stage. The Florist can move it anywhere, forwards or back; a Lost Wedding must be reopened first. */
export function setStage<W extends StagedWedding>(w: W, stage: Stage): W {
  if (!STAGES.includes(stage)) refuse("That isn't a wedding stage.");
  if (isLost(w)) refuse("This wedding was lost. Reopen it before moving it.");
  return { ...w, stage };
}

/** Mark a Wedding Lost, keeping the Stage it was lost at. The reason and note are optional. */
export function markLost<W extends StagedWedding>(w: W, why: { reason: LostReason | null; note: string | null }, on: IsoDate): W {
  if (isLost(w)) refuse("This wedding is already lost.");
  if (w.stage === "done") refuse("A finished wedding can't be lost.");
  return { ...w, lostOn: on, lostReason: why.reason, lostNote: why.note };
}

/** Bring a Lost Wedding back at the Stage it was lost at. */
export function reopen<W extends StagedWedding>(w: W): W {
  if (!isLost(w)) refuse("This wedding isn't lost.");
  return { ...w, lostOn: null, lostReason: null, lostNote: null };
}

/** Whether the date is committed: Booked or Done, and not Lost. */
export const isBooked = (w: Pick<StagedWedding, "stage" | "lostOn">) => !isLost(w) && (w.stage === "booked" || w.stage === "done");

export type WeddingState = { kind: "stage"; stage: Stage } | { kind: "lost"; stage: Stage; reason: LostReason | null };

export function weddingState(w: Pick<StagedWedding, "stage" | "lostOn" | "lostReason">): WeddingState {
  return isLost(w) ? { kind: "lost", stage: w.stage, reason: w.lostReason } : { kind: "stage", stage: w.stage };
}

/** The filters the Weddings list offers: everything, open (not lost or done), each Stage, and Lost. */
export const WEDDING_FILTERS = ["open", "all", ...STAGES, "lost"] as const;
export type WeddingFilter = (typeof WEDDING_FILTERS)[number];

export function inWeddingFilter(w: Pick<StagedWedding, "stage" | "lostOn">, filter: WeddingFilter): boolean {
  if (filter === "all") return true;
  if (filter === "lost") return isLost(w);
  if (isLost(w)) return false;
  return filter === "open" ? w.stage !== "done" : w.stage === filter;
}

/**
 * The title a new Wedding gets unless the Florist types one: the couple's names, then
 * "wedding", such as "Sophie & James Hart wedding".
 */
export const defaultTitle = (names: string) => `${names.trim()} wedding`;
