import { describe, expect, it } from "vitest";
import { calendarItems, checkTimeOff, comingUp, monthGrid, type CalendarCouple } from "./index";

const w = (over: Partial<CalendarCouple> = {}): CalendarCouple => ({ id: "w1", names: "Sophie & James Hart", folder: "booked", date: "2030-06-15", ...over });
const june = { from: "2030-05-01", to: "2030-06-30" };

describe("calendar", () => {
  it("shows a booked wedding day, with its final balance due a month before, and no check-in until one is added", () => {
    expect(calendarItems({ couples: [w()], meetings: [], invoices: [] }, june)).toEqual([
      { date: "2030-05-15", kind: "final_due", title: "Sophie & James Hart", coupleId: "w1" },
      { date: "2030-06-15", kind: "wedding", title: "Sophie & James Hart", coupleId: "w1" },
    ]);
  });

  it("shows a check-in the Florist adds, and drops the reminder once the final balance is invoiced", () => {
    const items = calendarItems(
      {
        couples: [w()],
        meetings: [{ id: "m1", coupleId: "w1", purpose: "check_in", date: "2030-05-18", time: "10:00" }],
        invoices: [{ coupleId: "w1", kind: "final", status: "draft", amountPence: 1 }],
      },
      june,
    );
    expect(items).toEqual([
      { date: "2030-05-18", time: "10:00", kind: "meeting", purpose: "check_in", title: "Sophie & James Hart", coupleId: "w1", meetingId: "m1" },
      { date: "2030-06-15", kind: "wedding", title: "Sophie & James Hart", coupleId: "w1" },
    ]);
  });

  it("pencils in a couple not booked yet, with no reminders, and leaves out lost couples and enquiries", () => {
    const couples = [w({ folder: "prospect" }), w({ id: "w2", names: "Brooks", folder: "lost" }), w({ id: "w3", names: "Patel", folder: "enquiries" })];
    expect(calendarItems({ couples, meetings: [], invoices: [] }, june)).toEqual([
      { date: "2030-06-15", kind: "wedding", title: "Sophie & James Hart", coupleId: "w1", tentative: true },
    ]);
  });

  it("lists meetings by time, each opening the meeting itself", () => {
    const meetings = [
      { id: "m2", coupleId: "w1", purpose: "follow_up" as const, date: "2030-05-02", time: "14:00" },
      { id: "m3", coupleId: "w1", purpose: "initial_consultation" as const, date: "2030-05-02", time: "09:30" },
    ];
    expect(calendarItems({ couples: [w({ folder: "prospect" })], meetings, invoices: [] }, { from: "2030-05-01", to: "2030-05-03" })).toEqual([
      { date: "2030-05-02", time: "09:30", kind: "meeting", purpose: "initial_consultation", title: "Sophie & James Hart", coupleId: "w1", meetingId: "m3" },
      { date: "2030-05-02", time: "14:00", kind: "meeting", purpose: "follow_up", title: "Sophie & James Hart", coupleId: "w1", meetingId: "m2" },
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
    const c = comingUp({ couples: [w({ date: "2030-05-15" })], meetings: [{ id: "m4", coupleId: "w1", purpose: "check_in", date: "2030-05-10", time: null }], invoices: [] }, "2030-05-01", 21);
    expect(c.items.map((e) => e.kind)).toEqual(["meeting", "wedding"]);
    expect(c.count).toBe(2);
    const reminders = comingUp({ couples: [w()], meetings: [], invoices: [] }, "2030-05-10", 14);
    expect(reminders.items.map((e) => e.kind)).toEqual(["final_due"]);
    expect(reminders.count).toBe(0);
  });
});

describe("time off", () => {
  it("shows on each day it covers within the range, beside a couple then", () => {
    const items = calendarItems(
      { couples: [w({ folder: "prospect", date: "2030-08-04" })], meetings: [], invoices: [], timeOff: [{ from: "2030-08-01", to: "2030-08-14", note: "Cornwall" }] },
      { from: "2030-08-03", to: "2030-08-05" },
    );
    expect(items.filter((e) => e.kind === "off").map((e) => e.date)).toEqual(["2030-08-03", "2030-08-04", "2030-08-05"]);
    expect(items.find((e) => e.kind === "wedding")).toMatchObject({ date: "2030-08-04", title: "Sophie & James Hart" });
  });

  it("isn't counted as work coming up", () => {
    const c = comingUp({ couples: [], meetings: [], invoices: [], timeOff: [{ from: "2030-08-01", to: "2030-08-02" }] }, "2030-08-01", 14);
    expect(c.count).toBe(0);
  });

  it("must end on or after its first day", () => {
    expect(() => checkTimeOff({ from: "2030-08-10", to: "2030-08-01" })).toThrow("Time off must end on or after its first day.");
  });
});
