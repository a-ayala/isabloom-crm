import { newMeeting, refuse, type IsoDate, type MeetingFormat, type MeetingPurpose } from "@/core";
import { findWedding } from "./find";
import type { Store } from "./store";

export type MeetingInput = { purpose: MeetingPurpose; format: MeetingFormat; date: IsoDate | null; time: string; notes: string | null };

export async function addMeeting(store: Store, weddingId: string, input: MeetingInput) {
  await findWedding(store, weddingId);
  await store.commit([{ insert: "meetings", row: { ...newMeeting(input), weddingId } }]);
}

/** Change a Meeting. Only one of this Wedding's can change, so a stale page can't change another's. */
export async function updateMeeting(store: Store, weddingId: string, id: string, input: MeetingInput) {
  const [m] = await store.find("meetings", { id, weddingId });
  if (!m) refuse("That meeting no longer exists.");
  await store.commit([{ update: "meetings", where: { id }, set: newMeeting(input) }]);
}

export async function removeMeeting(store: Store, weddingId: string, id: string) {
  await store.commit([{ delete: "meetings", where: { id, weddingId } }]);
}
