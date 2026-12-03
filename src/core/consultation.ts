import type { IsoDate } from "./dates";
import { refuse } from "./refusal";

/** How a Consultation is held. Only in-person and video ones have a slot in the calendar. */
export const CONSULTATION_MODES = ["in_person", "video", "email"] as const;
export type ConsultationMode = (typeof CONSULTATION_MODES)[number];

/** A time of day typed as H:MM or HH:MM, as "HH:MM". Null when blank or not a real time. */
export function parseClockTime(raw: string): string | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(raw.trim());
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2])];
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

/**
 * The Consultation to save from what the Florist entered. One held over email has no date or
 * time, so it stays off the calendar; any other needs a date. A linked Job must be the Client's own.
 */
export function newConsultation(input: {
  clientId: string;
  job: { id: string; clientId: string } | null;
  mode: ConsultationMode;
  date: IsoDate | null;
  time: string;
  title: string;
  notes: string | null;
}) {
  if (input.job && input.job.clientId !== input.clientId) refuse("That job is for another client.");
  const email = input.mode === "email";
  if (!email && !input.date) refuse("Pick a date, or choose email for a consultation held in writing.");
  const time = email || !input.time.trim() ? null : (parseClockTime(input.time) ?? refuse("Enter the time like 14:30."));
  return {
    clientId: input.clientId,
    jobId: input.job?.id ?? null,
    mode: input.mode,
    date: email ? null : input.date,
    time,
    title: input.title.trim() || "Consultation",
    notes: input.notes,
  };
}
