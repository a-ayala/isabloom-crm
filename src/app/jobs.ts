import {
  checkArchive,
  checkContractJob,
  checkPriceTyped,
  defaultTitle,
  deliveryTime,
  initialStage,
  jobActions,
  markLost,
  moveStage,
  refuse,
  reopen,
  type IsoDate,
  type JobType,
  type LostReason,
} from "@/core";
import { findClient, findContract, findJob } from "./find";
import { newId, type Change, type NewRow, type Store } from "./store";
import { venueFor } from "./venues";

/** Fields a page can write. The Venue is given by name and found or added; a blank title gets the default. */
export type JobValues = Omit<NewRow<"jobs">, "id" | "stage" | "venueId" | "title"> & { venue?: string | null; title?: string | null };

/**
 * Add a Job at the first Stage of its Pipeline. A typed value is only taken where the kind
 * allows it, and a Job attached to a Contract must suit it. A blank title gets the default.
 */
export async function createJob(store: Store, values: JobValues) {
  const { venue, title, ...rest } = values;
  const type = rest.type as JobType;
  const stage = initialStage(type);
  if (rest.valuePence != null) checkPriceTyped({ type, stage });
  if (rest.contractId) checkContractJob({ type, clientId: rest.clientId }, await findContract(store, rest.contractId));
  const named = title?.trim() || defaultTitle((await findClient(store, rest.clientId)).name, type);
  const { venueId, changes } = await venueFor(store, venue);
  const id = newId();
  await store.commit([...changes, { insert: "jobs", row: { ...rest, id, venueId: venueId ?? null, title: named, stage } }]);
  return { id };
}

type JobEdit = Partial<Omit<JobValues, "type" | "clientId" | "contractId">>;

/** The changes that edit a Job, checked against the rules. */
async function jobEdit(store: Store, id: string, values: JobEdit): Promise<Change[]> {
  const { venue, title, ...rest } = values;
  const job = await findJob(store, id);
  if (rest.valuePence !== undefined) checkPriceTyped(job);
  if (title !== undefined && !title?.trim()) refuse("Give the job a title.");
  const { venueId, changes } = await venueFor(store, venue);
  return [
    ...changes,
    { update: "jobs", where: { id }, set: { ...rest, ...(venueId !== undefined ? { venueId } : {}), ...(title ? { title: title.trim() } : {}) } },
  ];
}

export async function updateJob(store: Store, id: string, values: JobEdit) {
  await store.commit(await jobEdit(store, id, values));
}

/** What a Job's page posts as its Details. The day's delivery time is as typed, like 14:30. */
export type JobDetails = {
  title: string;
  date: IsoDate;
  venue: string | null;
  budgetPence: number | null;
  notes: string | null;
  valuePence: number | null;
  day: { deliveryTime: string; onSiteContact: string | null; access: string | null; hireItems: string | null; freelancers: string | null; notes: string | null };
};

/**
 * Save a Job's Details from its page: the enquiry, the value where its kind lets it be typed,
 * and the day where its kind has one. All of it is saved, or none.
 */
export async function saveJobDetails(store: Store, id: string, details: JobDetails) {
  const { valuePence, day, ...enquiry } = details;
  const can = jobActions(await findJob(store, id));
  const changes = await jobEdit(store, id, { ...enquiry, ...(can.priceTyped ? { valuePence } : {}) });
  const plan: Change[] = can.takesDay ? [{ upsert: "dayPlans", row: { jobId: id, ...day, deliveryTime: deliveryTime(day.deliveryTime) }, on: "jobId" }] : [];
  await store.commit([...changes, ...plan]);
}

export async function setStage(store: Store, id: string, stage: string, today: IsoDate) {
  const moved = moveStage(await findJob(store, id), stage, today);
  await store.commit([{ update: "jobs", where: { id }, set: { stage: moved.stage } }]);
}

export async function loseJob(store: Store, id: string, reason: LostReason, on: IsoDate) {
  const lost = markLost(await findJob(store, id), reason, on);
  await store.commit([{ update: "jobs", where: { id }, set: { lostReason: lost.lostReason, lostOn: lost.lostOn } }]);
}

export async function reopenJob(store: Store, id: string) {
  const open = reopen(await findJob(store, id));
  await store.commit([{ update: "jobs", where: { id }, set: { lostReason: open.lostReason, lostOn: open.lostOn } }]);
}

/** Archives a Job, with its Proposal, Quotes and Details. Refused while any of its Invoices is outstanding. */
export async function archiveJob(store: Store, id: string, on: IsoDate) {
  await findJob(store, id);
  checkArchive("job", await store.find("invoices", { jobId: id }));
  await store.commit([{ update: "jobs", where: { id }, set: { archivedOn: on } }]);
}

export async function restoreJob(store: Store, id: string) {
  await store.commit([{ update: "jobs", where: { id }, set: { archivedOn: null } }]);
}

/** The day part of a Job's Details, filled in as information arrives. */
export async function saveDayPlan(store: Store, jobId: string, values: Omit<NewRow<"dayPlans">, "jobId">) {
  await store.commit([{ upsert: "dayPlans", row: { jobId, ...values }, on: "jobId" }]);
}
