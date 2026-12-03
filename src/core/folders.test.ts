import { describe, expect, it } from "vitest";
import { FOLDERS, STAGES, studioFolders, type FolderBook } from "./index";

const wedding = (id: string, over: Partial<FolderBook["weddings"][number]> = {}): FolderBook["weddings"][number] => ({
  id,
  title: `${id} wedding`,
  stage: "booked",
  lostOn: null,
  date: "2030-06-15",
  roughDate: null,
  venue: null,
  valuePence: 400000,
  createdAt: "2030-01-01T10:00:00Z",
  ...over,
});

describe("the Studio's folders", () => {
  const book: FolderBook = {
    weddings: [
      wedding("older", { stage: "enquiry", createdAt: "2030-01-01T10:00:00Z", date: "2030-05-01" }),
      wedding("newer", { stage: "enquiry", createdAt: "2030-02-01T10:00:00Z", date: "2031-05-01" }),
      wedding("closed", { stage: "enquiry", lostOn: "2030-01-05" }),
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
  const names = (f: string) => folders.find((x) => x.folder === f)!.weddings.map((c) => c.id);

  it("are the Stages, in order, starting with Enquiries", () => {
    expect(FOLDERS).toEqual(STAGES);
    expect(folders.map((f) => f.folder)).toEqual(["enquiry", "consultation", "proposal", "booked", "done"]);
  });

  it("put the newest enquiry first, whatever its date, and leave lost ones out", () => {
    expect(names("enquiry")).toEqual(["newer", "older"]);
  });

  it("file weddings by Stage, soonest first with undated ones last, and leave lost ones out", () => {
    expect(names("booked")).toEqual(["sooner", "later", "undated"]);
    expect(names("consultation")).toEqual(["ward"]);
    expect(names("proposal")).toEqual([]);
  });

  it("put the most recent wedding first in Done", () => {
    expect(names("done")).toEqual(["recent", "old"]);
  });

  it("give each wedding its value and what has been paid", () => {
    const sooner = folders.find((f) => f.folder === "booked")!.weddings[0]!;
    expect(sooner).toMatchObject({ id: "sooner", valuePence: 400000, paidPence: 40000 });
  });
});
