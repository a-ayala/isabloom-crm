import { refuse } from "./refusal";
import type { IsoDate } from "./dates";

export type JobType = "wedding" | "contract" | "event" | "order";

const PIPELINES: Record<JobType, readonly string[] | null> = {
  wedding: ["Enquiry", "Consultation", "Proposal", "Deposit taken & booked", "Final details", "Done"],
  contract: ["Enquiry", "Quoted", "Active", "Ended"],
  event: ["Enquiry", "Quoted", "Booked", "Done"],
  order: null,
};

/** The first Stage at which a Job counts as booked: the date is committed. */
const BOOKED_FROM: Partial<Record<JobType, string>> = {
  wedding: "Deposit taken & booked",
  event: "Booked",
  contract: "Active",
};

const LABEL: Record<JobType, string> = { wedding: "wedding", contract: "contract", event: "event", order: "one-off order" };

/** "A wedding", "An event": a Job type to start a sentence with. */
export const aJob = (type: JobType) => `${type === "event" ? "An" : "A"} ${LABEL[type]}`;

/** Why a Job was Lost. */
export type LostReason = "budget" | "date_taken" | "went_elsewhere" | "no_reply" | "other";
export const LOST_REASONS: Record<LostReason, string> = {
  budget: "Over budget",
  date_taken: "Date already booked",
  went_elsewhere: "Went with another florist",
  no_reply: "Stopped replying",
  other: "Other",
};

/** The fields every Pipeline rule reads. `stage` stays where the Job was when it was Lost. */
export interface PipelineJob {
  type: JobType;
  stage: string | null;
  lostReason?: LostReason | null;
  lostOn?: IsoDate | null;
  /** A Contract's last day. Set when it moves to Ended, if the Florist hasn't set one. */
  endDate?: IsoDate | null;
}

/** The ordered Stages for a Job type, or null when that type has no Pipeline. */
export function pipelineFor(type: JobType): readonly string[] | null {
  return PIPELINES[type];
}

/** The Stage a new Job of this type starts at. */
export function initialStage(type: JobType): string | null {
  return PIPELINES[type]?.[0] ?? null;
}

export const isLost = (job: PipelineJob) => job.lostReason != null;

/**
 * Move a Job to another Stage of its own Pipeline. Moving backwards is allowed, for example
 * from Proposal back to Consultation when a Proposal needs refining. A Lost Job must be
 * reopened first. A Contract that Ends stops on its end date, or today if it has none,
 * so its Visits stop being offered for invoicing.
 */
export function moveStage<J extends PipelineJob>(job: J, stage: string, today: IsoDate): J {
  const pipeline = PIPELINES[job.type];
  if (!pipeline) refuse(`A ${LABEL[job.type]} has no pipeline.`);
  if (!pipeline.includes(stage)) refuse(`"${stage}" is not a ${LABEL[job.type]} stage.`);
  if (isLost(job)) refuse(`This ${LABEL[job.type]} was lost. Reopen it before moving it.`);
  if (job.type === "contract" && stage === "Ended") return { ...job, stage, endDate: job.endDate ?? today };
  return { ...job, stage };
}

/** Mark a Job Lost from whichever Stage it is at. Its Stage is kept as the Stage it was lost at. */
export function markLost<J extends PipelineJob>(job: J, reason: LostReason, on: IsoDate): J {
  if (!PIPELINES[job.type]) refuse(`A ${LABEL[job.type]} has no pipeline, so it can't be lost.`);
  if (isLost(job)) refuse(`This ${LABEL[job.type]} is already lost.`);
  if (job.stage === PIPELINES[job.type]!.at(-1)) refuse(`A finished ${LABEL[job.type]} can't be lost.`);
  return { ...job, lostReason: reason, lostOn: on };
}

/** Bring a Lost Job back at the Stage it was lost at. */
export function reopen<J extends PipelineJob>(job: J): J {
  if (!isLost(job)) refuse(`This ${LABEL[job.type]} isn't lost.`);
  return { ...job, lostReason: null, lostOn: null };
}

/**
 * Whether a Job's date is committed. Jobs without a Pipeline are booked when taken.
 * A Wedding or Event before its booked Stage is still pencilled in.
 */
export function isBooked(job: PipelineJob): boolean {
  if (isLost(job)) return false;
  const pipeline = PIPELINES[job.type];
  const from = BOOKED_FROM[job.type];
  if (!pipeline || !from) return true;
  if (job.type === "contract") return job.stage === "Active";
  const at = pipeline.indexOf(job.stage ?? "");
  return at >= pipeline.indexOf(from);
}

/** Where a Job stands today, for display. One-off orders have no Stage, so they go by their date. */
export type JobState =
  | { kind: "stage"; stage: string }
  | { kind: "lost"; stage: string; reason: LostReason }
  | { kind: "upcoming" }
  | { kind: "done" };

export function jobState(job: PipelineJob & { date?: IsoDate | null }, today: IsoDate): JobState {
  if (job.lostReason != null) return { kind: "lost", stage: job.stage ?? "", reason: job.lostReason };
  if (job.stage != null) return { kind: "stage", stage: job.stage };
  return job.date && job.date < today ? { kind: "done" } : { kind: "upcoming" };
}

/**
 * The filters the Jobs list offers for a Job type (or for every type, when null):
 * open work, each Stage of its Pipeline, and Lost; or Upcoming and Done for One-off orders.
 */
export function jobFilters(type: JobType | null): string[] {
  if (type === "order") return ["all", "upcoming", "done"];
  const pipeline = type ? PIPELINES[type] : null;
  return ["all", "open", ...(pipeline ?? []), "lost"];
}

/** Whether a Job belongs in a filter from `jobFilters`. Open means not lost and not finished. */
export function inJobFilter(job: PipelineJob & { date?: IsoDate | null }, filter: string, today: IsoDate): boolean {
  const state = jobState(job, today);
  switch (filter) {
    case "all":
      return true;
    case "lost":
      return state.kind === "lost";
    case "upcoming":
    case "done":
      return state.kind === filter;
    case "open": {
      if (state.kind === "lost" || state.kind === "done") return false;
      if (state.kind === "upcoming") return true;
      return state.stage !== PIPELINES[job.type]?.at(-1);
    }
    default:
      return state.kind === "stage" && state.stage === filter;
  }
}
