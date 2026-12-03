import {
  checkArchive,
  clockTime,
  defaultTitle,
  markLost,
  readCustomDetails,
  refuse,
  reopen,
  setStage,
  STAGES,
  type CustomDetail,
  type IsoDate,
  type LostReason,
  type PromptAfter,
  type Stage,
} from "@/core";
import { createClient, type ClientValues } from "./clients";
import { findClient, findWedding } from "./find";
import { newId, type Store } from "./store";
import { venueFor } from "./venues";

/** A Wedding's own details, as the Florist types them. */
export interface WeddingDetails {
  title: string;
  date: IsoDate | null;
  roughDate: string | null;
  venue: string | null;
  budgetPence: number | null;
  notes: string | null;
}

/**
 * Add a Wedding straight away, without an Enquiry: how the Florist backfills weddings she
 * already has, at whatever Stage they have reached. Usually a Wedding comes from converting
 * an Enquiry instead. A blank title gets the couple's names.
 */
export async function createWedding(store: Store, input: { client: { id: string } | ClientValues; stage: Stage } & Omit<WeddingDetails, "title"> & { title: string }) {
  if (!STAGES.includes(input.stage)) refuse("That isn't a wedding stage.");
  const clientId = "id" in input.client ? (await findClient(store, input.client.id)).id : (await createClient(store, input.client)).id;
  const names = "id" in input.client ? (await findClient(store, clientId)).name : input.client.name;
  const { venueId, changes } = await venueFor(store, input.venue);
  const id = newId();
  await store.commit([
    ...changes,
    {
      insert: "weddings",
      row: {
        id,
        clientId,
        stage: input.stage,
        title: input.title.trim() || defaultTitle(names),
        date: input.date,
        roughDate: input.date ? null : input.roughDate,
        venueId: venueId ?? null,
        budgetPence: input.budgetPence,
        notes: input.notes,
      },
    },
  ]);
  return { id };
}

export async function saveWeddingDetails(store: Store, id: string, details: WeddingDetails) {
  await findWedding(store, id);
  const { venue, title, ...rest } = details;
  if (!title.trim()) refuse("Give the wedding a title.");
  const { venueId, changes } = await venueFor(store, venue);
  await store.commit([
    ...changes,
    { update: "weddings", where: { id }, set: { ...rest, roughDate: rest.date ? null : rest.roughDate, title: title.trim(), venueId: venueId ?? null } },
  ]);
}

/** What the Florist types for the day. Times are as typed, like 14:30. */
export interface DayDetails {
  ceremonyTime: string;
  arrivalTime: string;
  takedown: string | null;
  venueContact: string | null;
  dayNotes: string | null;
  customDetails: CustomDetail[];
}

export async function saveDayDetails(store: Store, id: string, day: DayDetails) {
  await findWedding(store, id);
  await store.commit([
    {
      update: "weddings",
      where: { id },
      set: {
        ceremonyTime: clockTime(day.ceremonyTime),
        arrivalTime: clockTime(day.arrivalTime),
        takedown: day.takedown,
        venueContact: day.venueContact,
        dayNotes: day.dayNotes,
        customDetails: readCustomDetails(day.customDetails),
      },
    },
  ]);
}

export async function setWeddingStage(store: Store, id: string, stage: Stage) {
  const moved = setStage(await findWedding(store, id), stage);
  await store.commit([{ update: "weddings", where: { id }, set: { stage: moved.stage } }]);
}

/**
 * The Florist's answer to a "Move to …?" prompt. Yes moves the Wedding; either way the answer
 * is kept, so a prompt she always accepts is the evidence to make it a rule.
 */
export async function answerPrompt(store: Store, id: string, prompt: { after: PromptAfter; to: Stage }, accepted: boolean) {
  const w = await findWedding(store, id);
  const moved = accepted ? setStage(w, prompt.to) : w;
  await store.commit([
    { insert: "stagePrompts", row: { weddingId: id, after: prompt.after, suggested: prompt.to, accepted } },
    ...(accepted ? [{ update: "weddings" as const, where: { id }, set: { stage: moved.stage } }] : []),
  ]);
}

export async function loseWedding(store: Store, id: string, why: { reason: LostReason | null; note: string | null }, on: IsoDate) {
  const lost = markLost(await findWedding(store, id), why, on);
  await store.commit([{ update: "weddings", where: { id }, set: { lostOn: lost.lostOn, lostReason: lost.lostReason, lostNote: lost.lostNote } }]);
}

export async function reopenWedding(store: Store, id: string) {
  reopen(await findWedding(store, id));
  await store.commit([{ update: "weddings", where: { id }, set: { lostOn: null, lostReason: null, lostNote: null } }]);
}

/** Archives a Wedding with its Meetings and Proposal. Refused while any of its Invoices is outstanding. */
export async function archiveWedding(store: Store, id: string, on: IsoDate) {
  await findWedding(store, id);
  checkArchive("wedding", await store.find("invoices", { weddingId: id }));
  await store.commit([{ update: "weddings", where: { id }, set: { archivedOn: on } }]);
}

export async function restoreWedding(store: Store, id: string) {
  await store.commit([{ update: "weddings", where: { id }, set: { archivedOn: null } }]);
}
