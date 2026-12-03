import { newMeeting, refuse, type IsoDate, type MeetingFormat, type MeetingPurpose } from "@/core";
import { findCouple } from "./find";
import { newId, type Store } from "./store";

export type MeetingInput = { purpose: MeetingPurpose; format: MeetingFormat; date: IsoDate | null; time: string; notes: string | null };

export async function addMeeting(store: Store, coupleId: string, input: MeetingInput) {
  await findCouple(store, coupleId);
  const id = newId();
  await store.commit([{ insert: "meetings", row: { ...newMeeting(input), id, coupleId } }]);
  return { id };
}

/** Change a Meeting. Only one of this Couple's can change, so a stale page can't change another's. */
export async function updateMeeting(store: Store, coupleId: string, id: string, input: MeetingInput) {
  const [m] = await store.find("meetings", { id, coupleId });
  if (!m) refuse("That meeting no longer exists.");
  await store.commit([{ update: "meetings", where: { id }, set: newMeeting(input) }]);
}

/** Remove a Meeting. Only one of this Couple's can go, so a stale page can't remove another's. */
export async function removeMeeting(store: Store, coupleId: string, id: string) {
  await store.commit([{ delete: "meetings", where: { id, coupleId } }]);
}
