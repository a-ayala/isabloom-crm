import { binderEntries, clockTime, coupleValue, linkTitle, linkUrl, readCustomDetails, type CustomDetail, type EntryKind } from "@/core";
import { findCouple, one } from "./find";
import { newId, type Change, type Row, type Store } from "./store";

/** The Entry a new record of a kind goes in, under the record's own id. Commit it before the record. */
export const newEntry = (id: string, coupleId: string, kind: EntryKind, title: string | null = null): Change => ({ insert: "entries", row: { id, coupleId, kind, title } });

/** Marks an Entry as changed now. */
export const touched = (id: string): Change => ({ update: "entries", where: { id }, set: { updatedAt: new Date().toISOString() } });

/** A Couple's binder: its Entries, most recently made or changed first, its Day sheet if there is one, and its Value. */
export async function loadBinder(store: Store, coupleId: string) {
  const [entries, enquiries, notes, proposals, invoices, daySheets, links] = await Promise.all([
    store.find("entries", { coupleId }),
    store.find("enquiries", { coupleId }),
    store.find("notes", { coupleId }),
    store.find("proposals", { coupleId }),
    store.find("invoices", { coupleId }),
    store.find("daySheets", { coupleId }),
    store.find("links", { coupleId }),
  ]);
  return {
    entries: binderEntries(coupleId, { entries, enquiries, notes, proposals, invoices, daySheets, links }),
    daySheet: daySheets[0] ?? null,
    valuePence: coupleValue(proposals[0]),
  };
}

/** Their Enquiry as its page opens it, with the Couple whose binder it is in. */
export async function openEnquiry(store: Store, id: string) {
  const [entry, enquiry] = await Promise.all([one(store, "entries", { id, kind: "enquiry" }, "That enquiry no longer exists."), one(store, "enquiries", { id }, "That enquiry no longer exists.")]);
  return { enquiry: { ...enquiry, receivedAt: entry.createdAt }, couple: await findCouple(store, enquiry.coupleId) };
}

/** Put a Link in a Couple's binder: a web address, titled by the Florist or by its site. */
export async function addLink(store: Store, coupleId: string, link: { url: string; title: string | null }) {
  await findCouple(store, coupleId);
  const id = newId();
  await store.commit([newEntry(id, coupleId, "link", link.title?.trim() || null), { insert: "links", row: { id, coupleId, url: linkUrl(link.url) } }]);
  return { id };
}

/** A Link as its page opens it, with the Couple whose binder it is in. */
export async function openLink(store: Store, id: string) {
  const [entry, link] = await Promise.all([one(store, "entries", { id, kind: "link" }, "That link no longer exists."), one(store, "links", { id }, "That link no longer exists.")]);
  return { link: { id, url: link.url, title: linkTitle(entry.title, link.url), addedAt: entry.createdAt }, couple: await findCouple(store, link.coupleId) };
}

/** Take a Link out of a Couple's binder. */
export async function removeLink(store: Store, id: string) {
  const link = await one(store, "links", { id }, "That link no longer exists.");
  await store.commit([{ delete: "links", where: { id } }, { delete: "entries", where: { id } }]);
  return { coupleId: link.coupleId };
}

const findNote = async (store: Store, id: string) => {
  const [entry, note] = await Promise.all([one(store, "entries", { id, kind: "note" }, "That note no longer exists."), one(store, "notes", { id }, "That note no longer exists.")]);
  return { ...note, title: entry.title, createdAt: entry.createdAt, updatedAt: entry.updatedAt };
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
  await store.commit([newEntry(id, coupleId, "note"), { insert: "notes", row: { id, coupleId, body: null } }]);
  return { id };
}

export async function saveNote(store: Store, id: string, note: { title: string; body: string | null }) {
  await findNote(store, id);
  await store.commit([
    { update: "entries", where: { id }, set: { title: note.title.trim() || null, updatedAt: new Date().toISOString() } },
    { update: "notes", where: { id }, set: { body: note.body } },
  ]);
}

export async function deleteNote(store: Store, id: string) {
  const { coupleId } = await findNote(store, id);
  await store.commit([{ delete: "notes", where: { id } }, { delete: "entries", where: { id } }]);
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
  // A second save racing the first: the unique index keeps one Day sheet, and the other's Entry goes.
  await store.commit([newEntry(id, coupleId, "day"), { insert: "daySheets", row: { ...values, id, coupleId }, unless: "coupleId" }]);
  const [kept] = await store.find("daySheets", { coupleId });
  if (kept && kept.id !== id) await store.commit([{ delete: "entries", where: { id } }]);
}
