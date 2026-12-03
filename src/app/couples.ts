import { checkArchive, isFolder, moveCouple, refuse, type Folder, type IsoDate, type LostReason, type Source } from "@/core";
import { findCouple } from "./find";
import { newEntry } from "./entries";
import { newId, type Change, type Store } from "./store";
import { venueFor } from "./venues";

/** A Couple's own details, as the Florist types them: who they are, how to reach them, and their wedding. */
export interface CoupleDetails {
  names: string;
  email: string | null;
  phone: string | null;
  payer: string | null;
  date: IsoDate | null;
  roughDate: string | null;
  venue: string | null;
  budgetPence: number | null;
  source: Source | null;
}

const checkNames = (names: string) => names.trim() || refuse("Give the couple's names.");

/**
 * A new Couple, filed in a Folder: Enquiries when they get in touch, or another for a couple
 * she already has. Their message becomes their Enquiry, the first Entry in the binder.
 */
export async function createCouple(store: Store, input: CoupleDetails & { folder: Folder; message: string | null }) {
  if (!isFolder(input.folder)) refuse("That isn't a folder.");
  const { venue, message, ...details } = input;
  const { venueId, changes } = await venueFor(store, venue);
  const id = newId();
  const enquiryId = newId();
  const enquiry: Change[] = message?.trim() ? [newEntry(enquiryId, id, "enquiry"), { insert: "enquiries", row: { id: enquiryId, coupleId: id, message } }] : [];
  await store.commit([
    ...changes,
    { insert: "couples", row: { ...details, id, names: checkNames(details.names), roughDate: details.date ? null : details.roughDate, venueId: venueId ?? null } },
    ...enquiry,
  ]);
  return { id };
}

export async function saveCoupleDetails(store: Store, id: string, details: CoupleDetails) {
  await findCouple(store, id);
  const { venue, ...rest } = details;
  const names = checkNames(rest.names);
  const { venueId, changes } = await venueFor(store, venue);
  await store.commit([...changes, { update: "couples", where: { id }, set: { ...rest, names, roughDate: rest.date ? null : rest.roughDate, venueId: venueId ?? null } }]);
}

/** File a Couple in another Folder, whichever she chooses. Moving them to Lost can say why. */
export async function fileCouple(store: Store, id: string, folder: Folder, why?: { reason: LostReason | null; note: string | null }) {
  const moved = moveCouple(await findCouple(store, id), folder, why);
  await store.commit([{ update: "couples", where: { id }, set: { folder: moved.folder, lostReason: moved.lostReason, lostNote: moved.lostNote } }]);
}

/** Archives a Couple with their Meetings and Entries. Refused while any of their Invoices is outstanding. */
export async function archiveCouple(store: Store, id: string, on: IsoDate) {
  await findCouple(store, id);
  checkArchive(await store.find("invoices", { coupleId: id }));
  await store.commit([{ update: "couples", where: { id }, set: { archivedOn: on } }]);
}

export async function restoreCouple(store: Store, id: string) {
  await store.commit([{ update: "couples", where: { id }, set: { archivedOn: null } }]);
}
