import { describe, expect, it } from "vitest";
import { calendarEntries, checkTimeOff, comingUp, monthGrid, type CalendarWedding } from "./index";

const w = (over: Partial<CalendarWedding> = {}): CalendarWedding => ({ id: "w1", title: "Hart wedding", stage: "booked", lostOn: null, date: "2030-06-15", ...over });
const june = { from: "2030-05-01", to: "2030-06-30" };

describe("calendar", () => {
  it("shows a booked wedding's day, with its check-in and final balance due a month before", () => {
    expect(calendarEntries({ weddings: [w()], meetings: [], invoices: [] }, june)).toEqual([
      { date: "2030-05-15", kind: "check_in_due", title: "Hart wedding", weddingId: "w1" },
      { date: "2030-05-15", kind: "final_due", title: "Hart wedding", weddingId: "w1" },
      { date: "2030-06-15", kind: "wedding", title: "Hart wedding", weddingId: "w1" },
    ]);
  });

  it("drops the reminders once a check-in is booked and the final balance invoiced", () => {
    const entries = calendarEntries(
      {
        weddings: [w()],
        meetings: [{ weddingId: "w1", purpose: "check_in", date: "2030-05-18", time: "10:00" }],
        invoices: [{ weddingId: "w1", kind: "final", status: "draft", amountPence: 1 }],
      },
      june,
    );
    expect(entries).toEqual([
      { date: "2030-05-18", time: "10:00", kind: "meeting", purpose: "check_in", title: "Hart wedding", weddingId: "w1" },
      { date: "2030-06-15", kind: "wedding", title: "Hart wedding", weddingId: "w1" },
    ]);
  });

  it("pencils in a wedding not booked yet, with no reminders, and leaves out lost weddings and enquiries", () => {
    const weddings = [w({ stage: "proposal" }), w({ id: "w2", title: "Brooks wedding", lostOn: "2030-01-01" }), w({ id: "w3", title: "Patel wedding", stage: "enquiry" })];
    expect(calendarEntries({ weddings, meetings: [], invoices: [] }, june)).toEqual([
      { date: "2030-06-15", kind: "wedding", title: "Hart wedding", weddingId: "w1", tentative: true },
    ]);
  });

  it("lists meetings by time, with the wedding they are for", () => {
    const meetings = [
      { weddingId: "w1", purpose: "follow_up" as const, date: "2030-05-02", time: "14:00" },
      { weddingId: "w1", purpose: "initial_consultation" as const, date: "2030-05-02", time: "09:30" },
    ];
    expect(calendarEntries({ weddings: [w({ stage: "consultation" })], meetings, invoices: [] }, { from: "2030-05-01", to: "2030-05-03" })).toEqual([
      { date: "2030-05-02", time: "09:30", kind: "meeting", purpose: "initial_consultation", title: "Hart wedding", weddingId: "w1" },
      { date: "2030-05-02", time: "14:00", kind: "meeting", purpose: "follow_up", title: "Hart wedding", weddingId: "w1" },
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
  it("lists the next weeks and counts the weddings and meetings in them, reminders aside", () => {
    const c = comingUp({ weddings: [w({ date: "2030-05-15" })], meetings: [{ weddingId: "w1", purpose: "check_in", date: "2030-05-10", time: null }], invoices: [] }, "2030-05-01", 21);
    expect(c.entries.map((e) => e.kind)).toEqual(["meeting", "wedding"]);
    expect(c.count).toBe(2);
    const reminders = comingUp({ weddings: [w()], meetings: [], invoices: [] }, "2030-05-10", 14);
    expect(reminders.entries.map((e) => e.kind)).toEqual(["check_in_due", "final_due"]);
    expect(reminders.count).toBe(0);
  });
});

describe("time off", () => {
  it("shows on each day it covers within the range, beside a wedding then", () => {
    const entries = calendarEntries(
      { weddings: [w({ stage: "proposal", date: "2030-08-04" })], meetings: [], invoices: [], timeOff: [{ from: "2030-08-01", to: "2030-08-14", note: "Cornwall" }] },
      { from: "2030-08-03", to: "2030-08-05" },
    );
    expect(entries.filter((e) => e.kind === "off").map((e) => e.date)).toEqual(["2030-08-03", "2030-08-04", "2030-08-05"]);
    expect(entries.find((e) => e.kind === "wedding")).toMatchObject({ date: "2030-08-04", title: "Hart wedding" });
  });

  it("isn't counted as work coming up", () => {
    const c = comingUp({ weddings: [], meetings: [], invoices: [], timeOff: [{ from: "2030-08-01", to: "2030-08-02" }] }, "2030-08-01", 14);
    expect(c.count).toBe(0);
  });

  it("must end on or after its first day", () => {
    expect(() => checkTimeOff({ from: "2030-08-10", to: "2030-08-01" })).toThrow("Time off must end on or after its first day.");
  });
});
