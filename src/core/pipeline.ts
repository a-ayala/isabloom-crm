export type JobType = "wedding" | "contract" | "event" | "order";

const PIPELINES: Record<JobType, readonly string[] | null> = {
  wedding: ["Enquiry", "Proposal", "Deposit taken & booked", "Done", "Lost"],
  contract: ["Proposal", "Active", "Paused", "Ended"],
  event: null,
  order: null,
};

const LABEL: Record<JobType, string> = { wedding: "wedding", contract: "contract", event: "event", order: "one-off order" };

/** The ordered Stages for a Job type, or null when that type has no Pipeline. */
export function pipelineFor(type: JobType): readonly string[] | null {
  return PIPELINES[type];
}

/** The Stage a new Job of this type starts at. */
export function initialStage(type: JobType): string | null {
  return PIPELINES[type]?.[0] ?? null;
}

/** Move a Job to another Stage of its own Pipeline. */
export function moveStage<J extends { type: JobType; stage: string | null }>(job: J, stage: string): J {
  const pipeline = PIPELINES[job.type];
  if (!pipeline) throw new Error(`A ${LABEL[job.type]} has no pipeline.`);
  if (!pipeline.includes(stage)) throw new Error(`"${stage}" is not a ${LABEL[job.type]} stage.`);
  return { ...job, stage };
}
