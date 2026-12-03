import type { CalendarItem } from "@/core";

/** Where an item on the calendar opens: a Meeting opens itself, anything else about a Couple their binder, and Time off the list of it. */
export const calendarHref = (item: CalendarItem): string =>
  item.meetingId ? `/meetings/${item.meetingId}` : item.coupleId ? `/couples/${item.coupleId}` : "/calendar#time-off";
