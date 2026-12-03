import { describe, expect, it } from "vitest";
import { closeEnquiry, conversion, enquiryState, reopenEnquiry } from "./index";

const enquiry = {
  id: "e1",
  name: "Sophie & James Hart",
  email: "sophie@example.com",
  phone: null,
  date: "2030-06-15",
  roughDate: null,
  venueId: "v1",
  budgetPence: 350000,
  notes: "Loves sweet peas",
  weddingId: null,
  closedOn: null,
  lostReason: null,
  lostNote: null,
};

describe("an enquiry", () => {
  it("is open until it is converted or closed", () => {
    expect(enquiryState(enquiry)).toBe("open");
    expect(enquiryState({ ...enquiry, weddingId: "w1" })).toBe("converted");
    expect(enquiryState({ ...enquiry, closedOn: "2030-01-01" })).toBe("closed");
  });

  it("converts into a Client and a Wedding, carrying its details across", () => {
    expect(conversion(enquiry)).toEqual({
      client: { name: "Sophie & James Hart", email: "sophie@example.com", phone: null },
      wedding: {
        title: "Sophie & James Hart wedding",
        date: "2030-06-15",
        roughDate: null,
        venueId: "v1",
        budgetPence: 350000,
        notes: "Loves sweet peas",
        stage: "consultation",
        enquiryId: "e1",
      },
    });
  });

  it("can only be converted once, and not once closed", () => {
    expect(() => conversion({ ...enquiry, weddingId: "w1" })).toThrow("This enquiry is already a wedding.");
    expect(() => conversion({ ...enquiry, closedOn: "2030-01-01" })).toThrow("This enquiry is closed. Reopen it before converting it.");
  });

  it("closes with an optional reason, and reopens", () => {
    const closed = closeEnquiry(enquiry, { reason: "no_reply", note: null }, "2030-01-01");
    expect(closed).toMatchObject({ closedOn: "2030-01-01", lostReason: "no_reply" });
    expect(() => closeEnquiry(closed, { reason: null, note: null }, "2030-01-02")).toThrow("This enquiry is already closed.");
    expect(reopenEnquiry(closed)).toMatchObject({ closedOn: null, lostReason: null, lostNote: null });
    expect(() => closeEnquiry({ ...enquiry, weddingId: "w1" }, { reason: null, note: null }, "2030-01-01")).toThrow(
      "This enquiry is already a wedding. Mark the wedding lost instead.",
    );
  });
});
