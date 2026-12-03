import { addDays, type IsoDate } from "./dates";
import { refuse } from "./refusal";
import { clockTime } from "./time";
import { isBooked, type Stage } from "./wedding";

export const MEETING_PURPOSES = ["initial_consultation", "follow_up", "check_in"] as const;
export type MeetingPurpose = (typeof MEETING_PURPOSES)[number];

export const MEETING_FORMATS = ["call", "studio", "venue"] as const;
export type MeetingFormat = (typeof MEETING_FORMATS)[number];

/** Days before the wedding that "Check-in due" starts to show, about five weeks. */
export const CHECK_IN_DUE_DAYS = 35;

/** The Meeting to save from what the Florist entered. It needs a date, so it has its place on the calendar. */
export function newMeeting(input: { purpose: MeetingPurpose; format: MeetingFormat; date: IsoDate | null; time: string; notes: string | null }) {
  return {
    purpose: input.purpose,
    format: input.format,
    date: input.date ?? refuse("Pick a date for the meeting."),
    time: clockTime(input.time),
    notes: input.notes?.trim() || null,
  };
}

/**
 * Whether a Wedding's Pre-wedding check-in is due: it is Booked, the day is at most five weeks
 * away and not yet here, and no check-in Meeting is booked. The CRM only shows it; it never books one.
 */
export function checkInDue(
  w: { stage: Stage; lostOn: IsoDate | null; date: IsoDate | null },
  meetings: readonly { purpose: MeetingPurpose }[],
  today: IsoDate,
): boolean {
  if (!isBooked(w) || w.stage === "done" || !w.date) return false;
  if (today >= w.date || today < addDays(w.date, -CHECK_IN_DUE_DAYS)) return false;
  return !meetings.some((m) => m.purpose === "check_in");
}
