import { describe, expect, it } from "vitest";
import { dashboard, finalDue, type DashboardBook } from "./index";

const today = "2030-05-20";
const wedding = (id: string, over: Partial<DashboardBook["weddings"][number]> = {}): DashboardBook["weddings"][number] => ({
  id,
  title: `${id} wedding`,
  stage: "booked",
  lostOn: null,
  date: "2030-06-15",
  valuePence: 400000,
  ...over,
});

describe("the final balance being due", () => {
  it("shows from six weeks before a booked wedding until a final balance invoice exists", () => {
    const w = wedding("hart");
    expect(finalDue(w, [], "2030-05-03")).toBe(false);
    expect(finalDue(w, [], "2030-05-04")).toBe(true);
    expect(finalDue(w, [{ kind: "final", status: "draft", amountPence: 1 }], "2030-05-04")).toBe(false);
    expect(finalDue(w, [{ kind: "final", status: "void", amountPence: 1 }], "2030-05-04")).toBe(true);
    expect(finalDue({ ...w, stage: "proposal" }, [], "2030-05-04")).toBe(false);
  });
});

describe("the dashboard", () => {
  const book: DashboardBook = {
    weddings: [
      wedding("ada", { stage: "enquiry", valuePence: null, date: null }),
      wedding("gone", { stage: "enquiry", valuePence: null, date: null, lostOn: "2030-01-01" }),
      wedding("hart"),
      wedding("nair", { stage: "proposal", date: "2030-09-01", valuePence: 300000 }),
      wedding("ward", { stage: "consultation", valuePence: null, date: null }),
      wedding("lost", { stage: "proposal", lostOn: "2030-02-01" }),
      wedding("done", { stage: "done", date: "2030-04-01", valuePence: 200000 }),
    ],
    invoices: [
      { weddingId: "hart", label: "hart wedding", kind: "deposit", status: "paid", amountPence: 40000, dueOn: "2030-01-15", paidAt: "2030-05-02T10:00:00Z" },
      { weddingId: "done", label: "done wedding", kind: "deposit", status: "paid", amountPence: 20000, dueOn: "2029-06-01", paidAt: "2029-06-01T10:00:00Z" },
      { weddingId: "done", label: "done wedding", kind: "final", status: "sent", amountPence: 170000, dueOn: "2030-03-01", paidAt: null },
    ],
    meetings: [],
  };
  const d = dashboard(book, today);

  it("lists what needs attention, each linked to its record", () => {
    expect(d.attention).toEqual([
      { kind: "overdue", weddingId: "done", label: "done wedding", pence: 170000, date: "2030-03-01" },
      { kind: "check_in", weddingId: "hart", label: "hart wedding", date: "2030-06-15" },
      { kind: "final_due", weddingId: "hart", label: "hart wedding", pence: 360000, date: "2030-06-15" },
      { kind: "unbilled", weddingId: "done", label: "done wedding", pence: 10000 },
      { kind: "enquiry", weddingId: "ada", label: "ada wedding" },
    ]);
  });

  it("counts open weddings at each stage with their value, lost ones aside", () => {
    expect(d.pipeline).toEqual([
      { stage: "enquiry", count: 1, valuePence: 0 },
      { stage: "consultation", count: 1, valuePence: 0 },
      { stage: "proposal", count: 1, valuePence: 300000 },
      { stage: "booked", count: 1, valuePence: 400000 },
      { stage: "done", count: 1, valuePence: 200000 },
    ]);
  });

  it("adds up money paid this month and year, outstanding, and expected", () => {
    expect(d.money).toEqual({ paidThisMonthPence: 40000, paidThisYearPence: 40000, outstandingPence: 170000, expectedPence: 670000 });
  });
});
