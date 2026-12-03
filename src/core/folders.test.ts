import { describe, expect, it } from "vitest";
import { studioFolders, type FolderBook } from "./index";

const couple = (id: string, over: Partial<FolderBook["couples"][number]> = {}): FolderBook["couples"][number] => ({
  id,
  names: `${id} names`,
  folder: "booked",
  date: "2030-06-15",
  roughDate: null,
  venue: null,
  valuePence: 400000,
  createdAt: "2030-01-01T10:00:00Z",
  ...over,
});

describe("the Studio's folders", () => {
  const book: FolderBook = {
    couples: [
      couple("older", { folder: "enquiring", createdAt: "2030-01-01T10:00:00Z", date: "2030-05-01", valuePence: null }),
      couple("newer", { folder: "enquiring", createdAt: "2030-02-01T10:00:00Z", date: "2031-05-01", valuePence: null }),
      couple("later", { date: "2031-01-01" }),
      couple("undated", { date: null }),
      couple("sooner", { date: "2030-07-01" }),
      couple("gone", { folder: "lost" }),
      couple("ward", { folder: "prospect" }),
      couple("old", { folder: "done", date: "2029-01-01" }),
      couple("recent", { folder: "done", date: "2029-09-01" }),
    ],
    invoices: [
      { coupleId: "sooner", kind: "deposit", status: "paid", amountPence: 40000 },
      { coupleId: "sooner", kind: "final", status: "sent", amountPence: 360000 },
      { coupleId: "later", kind: "deposit", status: "paid", amountPence: 50000 },
    ],
  };
  const folders = studioFolders(book);
  const ids = (f: string) => folders.find((x) => x.folder === f)!.couples.map((c) => c.id);

  it("are Enquiring, Prospect, Booked, Done and Lost", () => {
    expect(folders.map((f) => f.folder)).toEqual(["enquiring", "prospect", "booked", "done", "lost"]);
  });

  it("put the newest enquiry first, whatever its date", () => {
    expect(ids("enquiring")).toEqual(["newer", "older"]);
  });

  it("put couples soonest first with undated ones last", () => {
    expect(ids("booked")).toEqual(["sooner", "later", "undated"]);
    expect(ids("prospect")).toEqual(["ward"]);
  });

  it("put the most recent couple first in Done and Lost", () => {
    expect(ids("done")).toEqual(["recent", "old"]);
    expect(ids("lost")).toEqual(["gone"]);
  });

  it("give each couple its value and what has been paid", () => {
    expect(folders.find((f) => f.folder === "booked")!.couples[0]).toMatchObject({ id: "sooner", valuePence: 400000, paidPence: 40000 });
  });

  it("show what each folder holds: how many, their value, and what is paid", () => {
    expect(folders.find((f) => f.folder === "booked")!.figures).toEqual({ count: 3, valuePence: 1200000, paidPence: 90000 });
    expect(folders.find((f) => f.folder === "enquiring")!.figures).toEqual({ count: 2, valuePence: 0, paidPence: 0 });
  });
});
