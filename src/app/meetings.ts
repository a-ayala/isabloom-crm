import { newMeeting, refuse, type IsoDate, type MeetingFormat, type MeetingPurpose } from "@/core";
import { findWedding } from "./find";
import { newPaper, touched } from "./papers";
import { newId, type Store } from "./store";

export type MeetingInput = { purpose: MeetingPurpose; format: MeetingFormat; date: IsoDate | null; time: string; notes: string | null };

export async function addMeeting(store: Store, weddingId: string, input: MeetingInput) {
  await findWedding(store, weddingId);
  const id = newId();
  await store.commit([newPaper(id, weddingId, "meeting"), { insert: "meetings", row: { ...newMeeting(input), id, weddingId } }]);
  return { id };
}

/** Change a Meeting. Only one of this Wedding's can change, so a stale page can't change another's. */
export async function updateMeeting(store: Store, weddingId: string, id: string, input: MeetingInput) {
  const [m] = await store.find("meetings", { id, weddingId });
  if (!m) refuse("That meeting no longer exists.");
  await store.commit([touched(id), { update: "meetings", where: { id }, set: newMeeting(input) }]);
}

/** Remove a Meeting and its Paper. Only one of this Wedding's can go, so a stale page can't remove another's. */
export async function removeMeeting(store: Store, weddingId: string, id: string) {
  await store.commit([
    { delete: "meetings", where: { id, weddingId } },
    { delete: "papers", where: { id, weddingId } },
  ]);
}
