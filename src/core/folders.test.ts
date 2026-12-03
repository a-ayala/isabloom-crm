import { describe, expect, it } from "vitest";
import { clientDocuments, FOLDERS, folderMove, studioFolders, type FolderBook } from "./index";

const wedding = (id: string, over: Partial<FolderBook["weddings"][number]> = {}): FolderBook["weddings"][number] => ({
  id,
  title: `${id} wedding`,
  stage: "booked",
  lostOn: null,
  date: "2030-06-15",
  roughDate: null,
  venue: null,
  valuePence: 400000,
  ...over,
});
const enquiry = (id: string, over: Partial<FolderBook["enquiries"][number]> = {}): FolderBook["enquiries"][number] => ({
  id,
  name: id,
  date: null,
  roughDate: null,
  venue: null,
  weddingId: null,
  closedOn: null,
  createdAt: "2030-01-01T10:00:00Z",
  ...over,
});

describe("the Studio's folders", () => {
  const book: FolderBook = {
    enquiries: [
      enquiry("Older", { createdAt: "2030-01-01T10:00:00Z" }),
      enquiry("Newer", { createdAt: "2030-02-01T10:00:00Z" }),
      enquiry("Converted", { weddingId: "x" }),
      enquiry("Closed", { closedOn: "2030-01-05" }),
    ],
    weddings: [
      wedding("later", { date: "2031-01-01" }),
      wedding("undated", { date: null }),
      wedding("sooner", { date: "2030-07-01" }),
      wedding("lost", { lostOn: "2030-01-01" }),
      wedding("ward", { stage: "consultation" }),
      wedding("old", { stage: "done", date: "2029-01-01" }),
      wedding("recent", { stage: "done", date: "2029-09-01" }),
    ],
    invoices: [
      { weddingId: "sooner", kind: "deposit", status: "paid", amountPence: 40000 },
      { weddingId: "sooner", kind: "final", status: "sent", amountPence: 360000 },
    ],
  };
  const folders = studioFolders(book);
  const names = (f: string) => folders.find((x) => x.folder === f)!.clients.map((c) => c.id);

  it("has Enquiries, then one folder for each Stage, in order", () => {
    expect(folders.map((f) => f.folder)).toEqual([...FOLDERS]);
    expect(FOLDERS).toEqual(["enquiries", "consultation", "proposal", "booked", "done"]);
  });

  it("files open enquiries, newest first, and leaves converted and closed ones out", () => {
    expect(names("enquiries")).toEqual(["Newer", "Older"]);
  });

  it("files weddings by Stage, soonest first with undated ones last, and leaves lost ones out", () => {
    expect(names("booked")).toEqual(["sooner", "later", "undated"]);
    expect(names("consultation")).toEqual(["ward"]);
    expect(names("proposal")).toEqual([]);
  });

  it("puts the most recent wedding first in Done", () => {
    expect(names("done")).toEqual(["recent", "old"]);
  });

  it("gives each wedding its value and what has been paid", () => {
    const sooner = folders.find((f) => f.folder === "booked")!.clients[0]!;
    expect(sooner).toMatchObject({ kind: "wedding", valuePence: 400000, paidPence: 40000 });
  });
});

describe("moving a client to another folder", () => {
  it("sets a wedding's Stage", () => {
    expect(folderMove("wedding", "consultation", "booked")).toEqual({ kind: "stage", stage: "booked" });
    expect(folderMove("wedding", "done", "proposal")).toEqual({ kind: "stage", stage: "proposal" });
  });

  it("converts an enquiry moved to Consultations", () => {
    expect(folderMove("enquiry", "enquiries", "consultation")).toEqual({ kind: "convert" });
  });

  it("can't put a wedding back into Enquiries, skip an enquiry past Consultations, or stay put", () => {
    expect(folderMove("wedding", "booked", "enquiries")).toBeNull();
    expect(folderMove("enquiry", "enquiries", "booked")).toBeNull();
    expect(folderMove("wedding", "booked", "booked")).toBeNull();
  });
});

describe("a client's documents", () => {
  it("lists the notes, meetings, proposal, invoices and the day, in that order", () => {
    const docs = clientDocuments({
      notes: "<p>Wild and meadowy</p>",
      meetings: [{ id: "m1", purpose: "initial_consultation", date: "2030-01-10" }],
      proposal: { id: "p1", sentOn: "2030-01-20", valuePence: 400000 },
      invoices: [{ id: "i1", number: "INV-1001", kind: "deposit", status: "paid", amountPence: 40000 }],
      day: { ceremonyTime: "13:00", arrivalTime: null, takedown: null, venueContact: null, dayNotes: null, customDetails: [] },
    });
    expect(docs.map((d) => d.kind)).toEqual(["notes", "meeting", "proposal", "invoice", "day"]);
  });

  it("leaves out what doesn't exist yet", () => {
    const docs = clientDocuments({
      notes: null,
      meetings: [],
      proposal: null,
      invoices: [{ id: "i9", number: "INV-1009", kind: "deposit", status: "void", amountPence: 1 }],
      day: { ceremonyTime: null, arrivalTime: null, takedown: null, venueContact: null, dayNotes: null, customDetails: [] },
    });
    expect(docs.map((d) => d.kind)).toEqual(["invoice"]);
  });
});
