import { describe, expect, it } from "vitest";
import { calendarEntries, comingUp, monthGrid } from "./index";

const grove = {
  id: "c1",
  type: "contract" as const,
  title: "Lobby flowers",
  venue: "The Grove Hotel",
  stage: "Active",
  startDate: "2026-12-03",
  everyDays: 14,
  skipped: ["2026-12-17"],
};

describe("calendar", () => {
  it("shows active contract visits with a flower-ordering day before each, minus skipped visits", () => {
    expect(calendarEntries({ jobs: [grove], consultations: [] }, { from: "2026-12-01", to: "2026-12-31" })).toEqual([
      { date: "2026-12-02", kind: "buy", title: "Order flowers: The Grove Hotel", jobId: "c1" },
      { date: "2026-12-03", kind: "contract", title: "The Grove Hotel visit", jobId: "c1" },
      { date: "2026-12-30", kind: "buy", title: "Order flowers: The Grove Hotel", jobId: "c1" },
      { date: "2026-12-31", kind: "contract", title: "The Grove Hotel visit", jobId: "c1" },
    ]);
  });

  it("leaves out contracts that are not active, visits in a pause, and weddings that were lost", () => {
    const jobs = [
      { ...grove, stage: "Quoted" },
      { ...grove, id: "c2", pauses: [{ from: "2026-12-01", to: null }] },
      { id: "w1", type: "wedding" as const, title: "Brooks wedding", stage: "Proposal", lostReason: "budget" as const, date: "2026-12-12" },
    ];
    expect(calendarEntries({ jobs, consultations: [] }, { from: "2026-12-01", to: "2026-12-31" })).toEqual([]);
  });

  it("pencils in a wedding that is not booked yet, with no check-in or flower order", () => {
    const jobs = [{ id: "w1", type: "wedding" as const, title: "Ward wedding", stage: "Consultation", date: "2027-03-20" }];
    expect(calendarEntries({ jobs, consultations: [] }, { from: "2027-02-01", to: "2027-03-31" })).toEqual([
      { date: "2027-03-20", kind: "wedding", title: "Ward wedding", jobId: "w1", tentative: true },
    ]);
  });

  it("adds a pre-wedding check-in a month before a booked wedding", () => {
    const jobs = [{ id: "w1", type: "wedding" as const, title: "Hart wedding", stage: "Deposit taken & booked", date: "2027-03-20" }];
    expect(calendarEntries({ jobs, consultations: [] }, { from: "2027-02-01", to: "2027-03-31" })).toEqual([
      { date: "2027-02-20", kind: "checkin", title: "Pre-wedding check-in: Hart wedding", jobId: "w1" },
      { date: "2027-03-17", kind: "buy", title: "Order flowers: Hart wedding", jobId: "w1" },
      { date: "2027-03-20", kind: "wedding", title: "Hart wedding", jobId: "w1" },
    ]);
  });

  it("shows a moved visit on its new date, with flowers ordered the day before", () => {
    const moved = { ...grove, skipped: [], moves: [{ from: "2026-12-17", to: "2026-12-21" }] };
    const entries = calendarEntries({ jobs: [moved], consultations: [] }, { from: "2026-12-15", to: "2026-12-22" });
    expect(entries).toEqual([
      { date: "2026-12-20", kind: "buy", title: "Order flowers: The Grove Hotel", jobId: "c1" },
      { date: "2026-12-21", kind: "contract", title: "The Grove Hotel visit", jobId: "c1" },
    ]);
  });

  it("leaves email consultations off the calendar, even with a date", () => {
    const consultations = [
      { jobId: "w1", mode: "email" as const, date: null, title: "Consultation by email" },
      { jobId: "w1", mode: "email" as const, date: "2026-12-08", time: "10:00", title: "Ideas by email" },
    ];
    expect(calendarEntries({ jobs: [], consultations }, { from: "2026-12-01", to: "2026-12-31" })).toEqual([]);
  });

  it("orders flowers 3 days before a booked wedding and the day before an event, and lists consultations by time", () => {
    const jobs = [
      { id: "w1", type: "wedding" as const, title: "Hart wedding", stage: "Deposit taken & booked", date: "2026-12-12" },
      { id: "e1", type: "event" as const, title: "Wreath workshop", stage: "Booked", date: "2026-12-10" },
      { id: "o1", type: "order" as const, title: "Anniversary bouquet", stage: null, date: "2026-12-09" },
    ];
    const consultations = [{ jobId: "w2", mode: "in_person" as const, date: "2026-12-09", time: "11:00", title: "Consultation, Lucy Ward" }];
    expect(calendarEntries({ jobs, consultations }, { from: "2026-12-08", to: "2026-12-12" })).toEqual([
      { date: "2026-12-09", kind: "buy", title: "Order flowers: Hart wedding", jobId: "w1" },
      { date: "2026-12-09", kind: "buy", title: "Order flowers: Wreath workshop", jobId: "e1" },
      { date: "2026-12-09", kind: "order", title: "Anniversary bouquet", jobId: "o1" },
      { date: "2026-12-09", time: "11:00", kind: "consultation", title: "Consultation, Lucy Ward", jobId: "w2" },
      { date: "2026-12-10", kind: "event", title: "Wreath workshop", jobId: "e1" },
      { date: "2026-12-12", kind: "wedding", title: "Hart wedding", jobId: "w1" },
    ]);
  });
});

describe("month grid", () => {
  it("lays a month out in six Monday-first weeks, with the months either side", () => {
    const g = monthGrid("2030-03", "2026-12-02");
    expect(g.month).toBe("2030-03");
    expect(g.days).toHaveLength(42);
    expect(g.days[0]).toBe("2030-02-25");
    expect(g.days[41]).toBe("2030-04-07");
    expect(g.prev).toBe("2030-02");
    expect(g.next).toBe("2030-04");
  });

  it("crosses the year, and starts on the 1st when the month starts on a Monday", () => {
    expect(monthGrid("2026-12", "2026-12-02")).toMatchObject({ prev: "2026-11", next: "2027-01" });
    expect(monthGrid("2027-01", "2026-12-02").prev).toBe("2026-12");
    expect(monthGrid("2029-10", "2026-12-02").days[0]).toBe("2029-10-01");
  });

  it("shows this month when none or a made-up one is asked for", () => {
    expect(monthGrid(null, "2026-12-02").month).toBe("2026-12");
    expect(monthGrid("2026-13", "2026-12-02").month).toBe("2026-12");
    expect(monthGrid("soon", "2026-12-02").month).toBe("2026-12");
  });
});

describe("coming up", () => {
  it("lists the next two weeks and counts the work in them, leaving flower-ordering days out of the count", () => {
    const jobs = [{ id: "w1", type: "wedding" as const, title: "Hart wedding", stage: "Deposit taken & booked", date: "2026-12-12" }];
    const consultations = [{ jobId: null, mode: "video" as const, date: "2026-12-15", title: "First chat" }];
    const later = [{ jobId: null, mode: "video" as const, date: "2026-12-16", title: "Too late" }];
    const c = comingUp({ jobs, consultations: [...consultations, ...later] }, "2026-12-02", 14);
    expect(c.entries.map((e) => e.title)).toEqual(["Order flowers: Hart wedding", "Hart wedding", "First chat"]);
    expect(c.count).toBe(2);
  });
});
