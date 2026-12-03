import { describe, expect, it } from "vitest";
import { dashboard, finalDue, type DashboardBook } from "./index";

const today = "2030-05-20";
const couple = (id: string, over: Partial<DashboardBook["couples"][number]> = {}): DashboardBook["couples"][number] => ({
  id,
  names: `${id} names`,
  folder: "booked",
  date: "2030-06-15",
  valuePence: 400000,
  ...over,
});

describe("the final balance being due", () => {
  it("shows from six weeks before a booked couple until a final balance invoice exists", () => {
    const w = couple("hart");
    expect(finalDue(w, [], "2030-05-03")).toBe(false);
    expect(finalDue(w, [], "2030-05-04")).toBe(true);
    expect(finalDue(w, [{ kind: "final", status: "draft", amountPence: 1 }], "2030-05-04")).toBe(false);
    expect(finalDue(w, [{ kind: "final", status: "void", amountPence: 1 }], "2030-05-04")).toBe(true);
    expect(finalDue({ ...w, folder: "prospect" }, [], "2030-05-04")).toBe(false);
  });
});

describe("the dashboard", () => {
  const book: DashboardBook = {
    couples: [
      couple("ada", { folder: "enquiring", valuePence: null, date: null }),
      couple("hart"),
      couple("nair", { folder: "prospect", date: "2030-09-01", valuePence: 300000 }),
      couple("ward", { folder: "prospect", valuePence: null, date: null }),
      couple("lost", { folder: "lost" }),
      couple("done", { folder: "done", date: "2030-04-01", valuePence: 200000 }),
    ],
    invoices: [
      { coupleId: "hart", label: "hart names", kind: "deposit", status: "paid", amountPence: 40000, dueOn: "2030-01-15", paidAt: "2030-05-02T10:00:00Z" },
      { coupleId: "done", label: "done names", kind: "deposit", status: "paid", amountPence: 20000, dueOn: "2029-06-01", paidAt: "2029-06-01T10:00:00Z" },
      { coupleId: "done", label: "done names", kind: "final", status: "sent", amountPence: 170000, dueOn: "2030-03-01", paidAt: null },
    ],
    meetings: [],
  };
  const d = dashboard(book, today);

  it("lists what needs attention, each linked to its record", () => {
    expect(d.attention).toEqual([
      { kind: "overdue", coupleId: "done", label: "done names", pence: 170000, date: "2030-03-01" },
      { kind: "check_in", coupleId: "hart", label: "hart names", date: "2030-06-15" },
      { kind: "final_due", coupleId: "hart", label: "hart names", pence: 360000, date: "2030-06-15" },
      { kind: "unbilled", coupleId: "done", label: "done names", pence: 10000 },
      { kind: "enquiry", coupleId: "ada", label: "ada names" },
    ]);
  });

  it("adds up money paid this month and year, outstanding, and expected", () => {
    expect(d.money).toEqual({ paidThisMonthPence: 40000, paidThisYearPence: 40000, outstandingPence: 170000, expectedPence: 670000 });
  });
});
