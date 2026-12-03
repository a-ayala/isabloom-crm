import type { IsoDate } from "./dates";
import { refuse } from "./refusal";
import { clockTime } from "./time";

export const MEETING_PURPOSES = ["initial_consultation", "follow_up", "check_in"] as const;
export type MeetingPurpose = (typeof MEETING_PURPOSES)[number];

export const MEETING_FORMATS = ["call", "venue"] as const;
export type MeetingFormat = (typeof MEETING_FORMATS)[number];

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
