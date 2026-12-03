import { binderPapers, clockTime, linkTitle, linkUrl, readCustomDetails, type CustomDetail, type PaperKind } from "@/core";
import { findCouple, one } from "./find";
import { newId, type Change, type Row, type Store } from "./store";

/** The Paper a new record of a kind goes in, under the record's own id. Commit it before the record. */
export const newPaper = (id: string, coupleId: string, kind: PaperKind, title: string | null = null): Change => ({ insert: "papers", row: { id, coupleId, kind, title } });

/** Marks a Paper as changed now. */
export const touched = (id: string): Change => ({ update: "papers", where: { id }, set: { updatedAt: new Date().toISOString() } });

/** A Couple's binder: its Papers in the order they were made, and its Day sheet if there is one. */
export async function loadBinder(store: Store, coupleId: string) {
  const [papers, enquiries, notes, proposals, invoices, daySheets, links] = await Promise.all([
    store.find("papers", { coupleId }),
    store.find("enquiries", { coupleId }),
    store.find("notes", { coupleId }),
    store.find("proposals", { coupleId }),
    store.find("invoices", { coupleId }),
    store.find("daySheets", { coupleId }),
    store.find("links", { coupleId }),
  ]);
  return { papers: binderPapers(coupleId, { papers, enquiries, notes, proposals, invoices, daySheets, links }), daySheet: daySheets[0] ?? null };
}

/** Their Enquiry as its page opens it, with the Couple whose binder it is in. */
export async function openEnquiry(store: Store, id: string) {
  const [paper, enquiry] = await Promise.all([one(store, "papers", { id, kind: "enquiry" }, "That enquiry no longer exists."), one(store, "enquiries", { id }, "That enquiry no longer exists.")]);
  return { enquiry: { ...enquiry, receivedAt: paper.createdAt }, couple: await findCouple(store, enquiry.coupleId) };
}

/** Put a Link in a Couple's binder: a web address, titled by the Florist or by its site. */
export async function addLink(store: Store, coupleId: string, link: { url: string; title: string | null }) {
  await findCouple(store, coupleId);
  const id = newId();
  await store.commit([newPaper(id, coupleId, "link", link.title?.trim() || null), { insert: "links", row: { id, coupleId, url: linkUrl(link.url) } }]);
  return { id };
}

/** A Link as its page opens it, with the Couple whose binder it is in. */
export async function openLink(store: Store, id: string) {
  const [paper, link] = await Promise.all([one(store, "papers", { id, kind: "link" }, "That link no longer exists."), one(store, "links", { id }, "That link no longer exists.")]);
  return { link: { id, url: link.url, title: linkTitle(paper.title, link.url), addedAt: paper.createdAt }, couple: await findCouple(store, link.coupleId) };
}

/** Take a Link out of a Couple's binder. */
export async function removeLink(store: Store, id: string) {
  const link = await one(store, "links", { id }, "That link no longer exists.");
  await store.commit([{ delete: "links", where: { id } }, { delete: "papers", where: { id } }]);
  return { coupleId: link.coupleId };
}

const findNote = async (store: Store, id: string) => {
  const [paper, note] = await Promise.all([one(store, "papers", { id, kind: "note" }, "That note no longer exists."), one(store, "notes", { id }, "That note no longer exists.")]);
  return { ...note, title: paper.title, createdAt: paper.createdAt, updatedAt: paper.updatedAt };
};

/** A Note as its page opens it, with the Couple whose binder it is in. */
export async function openNote(store: Store, id: string) {
  const note = await findNote(store, id);
  return { note, couple: await findCouple(store, note.coupleId) };
}

/** Start a blank Note in a Couple's binder, ready to write in. */
export async function addNote(store: Store, coupleId: string) {
  await findCouple(store, coupleId);
  const id = newId();
  await store.commit([newPaper(id, coupleId, "note"), { insert: "notes", row: { id, coupleId, body: null } }]);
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
  const { coupleId } = await findNote(store, id);
  await store.commit([{ delete: "notes", where: { id } }, { delete: "papers", where: { id } }]);
  return { coupleId };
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

/** Save the Couple's one Day sheet, making it the first time. */
export async function saveDaySheet(store: Store, coupleId: string, day: DayDetails) {
  await findCouple(store, coupleId);
  const values: Partial<Row<"daySheets">> = {
    ceremonyTime: clockTime(day.ceremonyTime),
    arrivalTime: clockTime(day.arrivalTime),
    takedown: day.takedown,
    venueContact: day.venueContact,
    notes: day.notes,
    customDetails: readCustomDetails(day.customDetails),
  };
  const [sheet] = await store.find("daySheets", { coupleId });
  if (sheet) {
    await store.commit([touched(sheet.id), { update: "daySheets", where: { id: sheet.id }, set: values }]);
    return;
  }
  const id = newId();
  // A second save racing the first: the unique index keeps one Day sheet, and the other's Paper goes.
  await store.commit([newPaper(id, coupleId, "day"), { insert: "daySheets", row: { ...values, id, coupleId }, unless: "coupleId" }]);
  const [kept] = await store.find("daySheets", { coupleId });
  if (kept && kept.id !== id) await store.commit([{ delete: "papers", where: { id } }]);
}
