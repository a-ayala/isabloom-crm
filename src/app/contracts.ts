import {
  checkArchive,
  checkSchedule,
  checkVisitMove,
  checkVisitSkip,
  defaultTitle,
  initialStage,
  markLost,
  moveStage,
  refuse,
  reopen,
  type IsoDate,
  type LostReason,
  type Schedule,
} from "@/core";
import { findClient, findContract } from "./find";
import { newId, type NewRow, type Store } from "./store";
import { venueFor } from "./venues";

/** Fields a page can write. The Venue is given by name and found or added; a blank title gets the default. */
export type ContractValues = Omit<NewRow<"contracts">, "id" | "stage" | "venueId" | "title"> & { venue?: string | null; title?: string | null };

/** Refuses a Schedule that can't be right, when the write sets one. */
function checkContractSchedule(values: Partial<ContractValues>) {
  if (values.startDate && values.everyDays != null) {
    checkSchedule({ startDate: values.startDate, everyDays: values.everyDays, endDate: values.endDate ?? null });
  }
}

export async function createContract(store: Store, values: ContractValues) {
  checkContractSchedule(values);
  const { venue, title, ...rest } = values;
  const named = title?.trim() || defaultTitle((await findClient(store, rest.clientId)).name, "contract");
  const { venueId, changes } = await venueFor(store, venue);
  const id = newId();
  await store.commit([...changes, { insert: "contracts", row: { ...rest, id, venueId: venueId ?? null, title: named, stage: initialStage("contract")! } }]);
  return { id };
}

export async function updateContract(store: Store, id: string, values: Partial<Omit<ContractValues, "clientId">>) {
  checkContractSchedule(values);
  const { venue, title, ...rest } = values;
  if (title !== undefined && !title?.trim()) refuse("Give the contract a title.");
  await findContract(store, id);
  const { venueId, changes } = await venueFor(store, venue);
  await store.commit([
    ...changes,
    { update: "contracts", where: { id }, set: { ...rest, ...(venueId !== undefined ? { venueId } : {}), ...(title ? { title: title.trim() } : {}) } },
  ]);
}

/** A Contract's Schedule, with its Pauses and moved Visits, and its skipped Visits. */
export async function loadSchedule(store: Store, contractId: string) {
  const [contract, skipped, pauses, moves] = await Promise.all([
    findContract(store, contractId),
    store.find("skippedVisits", { contractId }),
    store.find("contractPauses", { contractId }),
    store.find("visitMoves", { contractId }),
  ]);
  const schedule: Schedule = {
    startDate: contract.startDate,
    everyDays: contract.everyDays,
    endDate: contract.endDate,
    pauses: pauses.map((p) => ({ from: p.from, to: p.to })),
    moves: moves.map((m) => ({ from: m.from, to: m.to })),
  };
  return { contract, schedule, skipped: skipped.map((s) => s.date) };
}

/** Move a Contract to a Stage. One that Ends gets its end date, so its Visits stop. */
export async function setContractStage(store: Store, id: string, stage: string, today: IsoDate) {
  const moved = moveStage(await findContract(store, id), stage, today);
  await store.commit([{ update: "contracts", where: { id }, set: { stage: moved.stage!, endDate: moved.endDate } }]);
}

export async function loseContract(store: Store, id: string, reason: LostReason, on: IsoDate) {
  const lost = markLost(await findContract(store, id), reason, on);
  await store.commit([{ update: "contracts", where: { id }, set: { lostReason: lost.lostReason, lostOn: lost.lostOn } }]);
}

export async function reopenContract(store: Store, id: string) {
  const open = reopen(await findContract(store, id));
  await store.commit([{ update: "contracts", where: { id }, set: { lostReason: open.lostReason, lostOn: open.lostOn } }]);
}

/** Archives a Contract, with its Jobs and Quotes. Refused while any Invoice of it or its Jobs is outstanding. */
export async function archiveContract(store: Store, id: string, on: IsoDate) {
  await findContract(store, id);
  const jobs = await store.find("jobs", { contractId: id });
  const [own, ofJobs] = await Promise.all([store.find("invoices", { contractId: id }), store.find("invoices", { jobId: jobs.map((j) => j.id) })]);
  checkArchive("contract", [...own, ...ofJobs]);
  await store.commit([{ update: "contracts", where: { id }, set: { archivedOn: on } }]);
}

export async function restoreContract(store: Store, id: string) {
  await store.commit([{ update: "contracts", where: { id }, set: { archivedOn: null } }]);
}

export async function addPause(store: Store, contractId: string, from: IsoDate, to: IsoDate | null) {
  if (to && to < from) refuse("A pause must end after it starts.");
  await store.commit([{ insert: "contractPauses", row: { contractId, from, to } }]);
}

export async function deletePause(store: Store, contractId: string, pauseId: string) {
  await store.commit([{ delete: "contractPauses", where: { id: pauseId, contractId } }]);
}

/** Move one Visit to another date, or back to its scheduled date when `to` is null. */
export async function moveVisit(store: Store, contractId: string, from: IsoDate, to: IsoDate | null) {
  const { schedule, skipped } = await loadSchedule(store, contractId);
  checkVisitMove(schedule, skipped, from, to);
  await store.commit([
    { delete: "visitMoves", where: { contractId, from } },
    ...(to && to !== from ? [{ insert: "visitMoves" as const, row: { contractId, from, to } }] : []),
  ]);
}

export async function toggleSkippedVisit(store: Store, contractId: string, date: IsoDate) {
  const { schedule, skipped } = await loadSchedule(store, contractId);
  checkVisitSkip(schedule, skipped, date);
  await store.commit([
    skipped.includes(date) ? { delete: "skippedVisits", where: { contractId, date } } : { insert: "skippedVisits", row: { contractId, date } },
  ]);
}
