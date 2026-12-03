import { describe, expect, it } from "vitest";
import { calendarHref } from "./calendar-href";

describe("an item on the calendar", () => {
  it("opens a meeting itself, a couple's day their binder, and time off the list of it", () => {
    expect(calendarHref({ date: "2030-05-02", kind: "meeting", title: "Ada & Ben", coupleId: "c1", meetingId: "m1" })).toBe("/meetings/m1");
    expect(calendarHref({ date: "2030-06-15", kind: "wedding", title: "Ada & Ben", coupleId: "c1" })).toBe("/couples/c1");
    expect(calendarHref({ date: "2030-08-01", kind: "off", title: "Cornwall" })).toBe("/calendar#time-off");
  });
});
