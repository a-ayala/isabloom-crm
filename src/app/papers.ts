import { clockTime, folderPapers, readCustomDetails, type CustomDetail, type PaperKind } from "@/core";
import { findWedding, one } from "./find";
import { newId, type Change, type Row, type Store } from "./store";

/** The Paper a new record of a kind goes in, under the record's own id. Commit it before the record. */
export const newPaper = (id: string, weddingId: string, kind: PaperKind, title: string | null = null): Change => ({ insert: "papers", row: { id, weddingId, kind, title } });

/** Marks a Paper as changed now. */
export const touched = (id: string): Change => ({ update: "papers", where: { id }, set: { updatedAt: new Date().toISOString() } });

/** A Wedding's folder: its Papers in the order they were made, and its Day sheet if there is one. */
export async function loadFolder(store: Store, weddingId: string) {
  const [papers, notes, meetings, proposals, invoices, daySheets] = await Promise.all([
    store.find("papers", { weddingId }),
    store.find("notes", { weddingId }),
    store.find("meetings", { weddingId }),
    store.find("proposals", { weddingId }),
    store.find("invoices", { weddingId }),
    store.find("daySheets", { weddingId }),
  ]);
  return { papers: folderPapers(weddingId, { papers, notes, meetings, proposals, invoices, daySheets }), daySheet: daySheets[0] ?? null };
}

const findNote = async (store: Store, id: string) => {
  const [paper, note] = await Promise.all([one(store, "papers", { id, kind: "note" }, "That note no longer exists."), one(store, "notes", { id }, "That note no longer exists.")]);
  return { ...note, title: paper.title, createdAt: paper.createdAt, updatedAt: paper.updatedAt };
};

/** A Note as its page opens it, with the Wedding whose folder it is in. */
export async function openNote(store: Store, id: string) {
  const note = await findNote(store, id);
  return { note, wedding: await findWedding(store, note.weddingId) };
}

/** Start a blank Note in a Wedding's folder, ready to write in. */
export async function addNote(store: Store, weddingId: string) {
  await findWedding(store, weddingId);
  const id = newId();
  await store.commit([newPaper(id, weddingId, "note"), { insert: "notes", row: { id, weddingId, body: null } }]);
  return { id };
}

export async function saveNote(store: Store, id: string, note: { title: string; body: string | null }) {
  await findNote(store, id);
  await store.commit([
    { update: "papers", where: { id }, set: { title: note.title.trim() || null, updatedAt: new Date().toISOString() } },
    { update: "notes", where: { id }, set: { body: note.body } },
  ]);
}

export async function deleteNote(store: Store, id: string) {
  const { weddingId } = await findNote(store, id);
  await store.commit([{ delete: "notes", where: { id } }, { delete: "papers", where: { id } }]);
  return { weddingId };
}

/** What the Florist types on the Day sheet. Times are as typed, like 14:30. */
export interface DayDetails {
  ceremonyTime: string;
  arrivalTime: string;
  takedown: string | null;
  venueContact: string | null;
  notes: string | null;
  customDetails: CustomDetail[];
}

/** Save the Wedding's one Day sheet, making it the first time. */
export async function saveDaySheet(store: Store, weddingId: string, day: DayDetails) {
  await findWedding(store, weddingId);
  const values: Partial<Row<"daySheets">> = {
    ceremonyTime: clockTime(day.ceremonyTime),
    arrivalTime: clockTime(day.arrivalTime),
    takedown: day.takedown,
    venueContact: day.venueContact,
    notes: day.notes,
    customDetails: readCustomDetails(day.customDetails),
  };
  const [sheet] = await store.find("daySheets", { weddingId });
  if (sheet) {
    await store.commit([touched(sheet.id), { update: "daySheets", where: { id: sheet.id }, set: values }]);
    return;
  }
  const id = newId();
  // A second save racing the first: the unique index keeps one Day sheet, and the other's Paper goes.
  await store.commit([newPaper(id, weddingId, "day"), { insert: "daySheets", row: { ...values, id, weddingId }, unless: "weddingId" }]);
  const [kept] = await store.find("daySheets", { weddingId });
  if (kept && kept.id !== id) await store.commit([{ delete: "papers", where: { id } }]);
}
