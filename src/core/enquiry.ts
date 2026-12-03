import type { IsoDate } from "./dates";
import { refuse } from "./refusal";
import { defaultTitle, type LostReason, type Stage } from "./wedding";

/** Where an Enquiry came from. */
export const SOURCES = ["website", "instagram", "email", "referral", "other"] as const;
export type Source = (typeof SOURCES)[number];

export interface EnquiryFacts {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  date: IsoDate | null;
  roughDate: string | null;
  venueId: string | null;
  budgetPence: number | null;
  notes: string | null;
  weddingId: string | null;
  closedOn: IsoDate | null;
  lostReason: LostReason | null;
  lostNote: string | null;
}

export type EnquiryState = "open" | "converted" | "closed";

export const enquiryState = (e: Pick<EnquiryFacts, "weddingId" | "closedOn">): EnquiryState =>
  e.weddingId ? "converted" : e.closedOn ? "closed" : "open";

/**
 * The Client and Wedding an Enquiry becomes when the Florist converts it. Its details carry
 * across, and the Wedding starts at Consultation, linked back to the Enquiry.
 */
export function conversion(e: EnquiryFacts) {
  const state = enquiryState(e);
  if (state === "converted") refuse("This enquiry is already a wedding.");
  if (state === "closed") refuse("This enquiry is closed. Reopen it before converting it.");
  return {
    client: { name: e.name, email: e.email, phone: e.phone },
    wedding: {
      title: defaultTitle(e.name),
      date: e.date,
      roughDate: e.date ? null : e.roughDate,
      venueId: e.venueId,
      budgetPence: e.budgetPence,
      notes: e.notes,
      stage: "consultation" as Stage,
      enquiryId: e.id,
    },
  };
}

/** Close an Enquiry that won't become a Wedding, with an optional reason. */
export function closeEnquiry<E extends Pick<EnquiryFacts, "weddingId" | "closedOn" | "lostReason" | "lostNote">>(
  e: E,
  why: { reason: LostReason | null; note: string | null },
  on: IsoDate,
): E {
  const state = enquiryState(e);
  if (state === "converted") refuse("This enquiry is already a wedding. Mark the wedding lost instead.");
  if (state === "closed") refuse("This enquiry is already closed.");
  return { ...e, closedOn: on, lostReason: why.reason, lostNote: why.note };
}

export function reopenEnquiry<E extends Pick<EnquiryFacts, "weddingId" | "closedOn" | "lostReason" | "lostNote">>(e: E): E {
  if (enquiryState(e) !== "closed") refuse("This enquiry isn't closed.");
  return { ...e, closedOn: null, lostReason: null, lostNote: null };
}
