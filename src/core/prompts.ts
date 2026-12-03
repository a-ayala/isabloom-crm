import type { IsoDate } from "./dates";
import { isLost, STAGES, type Stage } from "./wedding";

/** The key actions after which the CRM asks whether to move a Wedding on. */
export const PROMPT_AFTER = ["proposal_sent", "deposit_paid", "final_paid"] as const;
export type PromptAfter = (typeof PROMPT_AFTER)[number];

export interface StagePrompt {
  after: PromptAfter;
  to: Stage;
}

/**
 * The Stage to suggest after a key action, or null. The CRM records first and automates later
 * (ADR 0007): this only asks, and nothing moves unless the Florist says yes. It never suggests
 * moving back, staying put, or moving a Lost Wedding, and Done waits until the day has passed.
 */
export function stagePrompt(after: PromptAfter, w: { stage: Stage; date: IsoDate | null; lostOn: IsoDate | null }, today: IsoDate): StagePrompt | null {
  if (isLost(w)) return null;
  const to: Stage = after === "proposal_sent" ? "proposal" : after === "deposit_paid" ? "booked" : "done";
  if (STAGES.indexOf(to) <= STAGES.indexOf(w.stage)) return null;
  if (to === "done" && (!w.date || w.date >= today)) return null;
  return { after, to };
}
