import { closeEnquiry as close, conversion, reopenEnquiry as reopen, type IsoDate, type LostReason } from "@/core";
import { findEnquiry } from "./find";
import { newId, type NewRow, type Store } from "./store";
import { venueFor } from "./venues";

/** What the Florist types for an Enquiry. The Venue is given by name and found or added. */
export type EnquiryValues = Pick<NewRow<"enquiries">, "name" | "email" | "phone" | "date" | "roughDate" | "source" | "budgetPence" | "notes"> & {
  venue: string | null;
};

export async function createEnquiry(store: Store, values: EnquiryValues) {
  const { venue, ...rest } = values;
  const { venueId, changes } = await venueFor(store, venue);
  const id = newId();
  await store.commit([...changes, { insert: "enquiries", row: { ...rest, id, venueId: venueId ?? null } }]);
  return { id };
}

export async function updateEnquiry(store: Store, id: string, values: EnquiryValues) {
  await findEnquiry(store, id);
  const { venue, ...rest } = values;
  const { venueId, changes } = await venueFor(store, venue);
  await store.commit([...changes, { update: "enquiries", where: { id }, set: { ...rest, venueId: venueId ?? null } }]);
}

/**
 * Convert an Enquiry into a Client and a Wedding, whenever the Florist chooses. Its details
 * carry across, and the Enquiry stays linked to the Wedding it became.
 */
export async function convertEnquiry(store: Store, id: string) {
  const { client, wedding } = conversion(await findEnquiry(store, id));
  const clientId = newId();
  const weddingId = newId();
  await store.commit([
    { insert: "clients", row: { ...client, id: clientId } },
    { insert: "weddings", row: { ...wedding, id: weddingId, clientId } },
    { update: "enquiries", where: { id }, set: { weddingId } },
  ]);
  return { weddingId };
}

export async function closeEnquiry(store: Store, id: string, why: { reason: LostReason | null; note: string | null }, on: IsoDate) {
  const closed = close(await findEnquiry(store, id), why, on);
  await store.commit([{ update: "enquiries", where: { id }, set: { closedOn: closed.closedOn, lostReason: closed.lostReason, lostNote: closed.lostNote } }]);
}

export async function reopenEnquiry(store: Store, id: string) {
  reopen(await findEnquiry(store, id));
  await store.commit([{ update: "enquiries", where: { id }, set: { closedOn: null, lostReason: null, lostNote: null } }]);
}
