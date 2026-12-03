import { z } from "astro/zod";
import type { IsoDate } from "@/core";
import { cleanRichText } from "@/lib/rich-text";

/**
 * Fields for action inputs. Each reads one posted value, trimmed (a blank or missing field
 * reads as ""), and either turns it into a value or refuses it with a sentence for the Florist.
 */
const field = <T>(read: (raw: string) => T | undefined, message: string) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : ""),
    z.string().transform((raw, ctx): T => {
      const value = read(raw);
      if (value !== undefined) return value;
      ctx.issues.push({ code: "custom", message, input: raw });
      return z.NEVER;
    }),
  );

/** Text that may be blank, as "". */
export const text = () => field((s) => s, "");
/** Text that may be blank, as null. */
export const optional = () => field((s) => s || null, "");
/** Rich text from the editor, cleaned to its few allowed tags, or null when blank. */
export const richText = () => field((s) => cleanRichText(s), "");
/** Text that must be given. */
export const required = (message: string) => field((s) => s || undefined, message);

/** "1,200.50" or "£1200" to pence; undefined when it isn't an amount. */
export function readPounds(raw: string): number | undefined {
  const v = raw.replace(/[£,\s]/g, "");
  return /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : undefined;
}
const AMOUNT = "Enter an amount in pounds, like 1200 or 1,200.50.";
/** An amount in pounds, as pence. Blank is null, unless the amount is required. */
export const pounds = (required?: string) =>
  field((s) => (s ? readPounds(s) : required ? undefined : null), required ?? AMOUNT);

/** A YYYY-MM-DD date that exists on the calendar (not 2030-02-31); undefined otherwise. */
export function readDate(raw: string): IsoDate | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return undefined;
  const d = new Date(`${raw}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === raw ? raw : undefined;
}
/** A date that must be given. */
export const date = (message: string) => field(readDate, message);
/** A date that may be blank, as null. */
export const optionalDate = () => field((s) => (s ? readDate(s) : null), "Pick a real date.");

/** One of a fixed list. Refused with the message, or, given a fallback, anything else reads as that. */
export function choice<const T extends string>(options: readonly T[], or: string | { fallback: T }) {
  const pick = (s: string) => ((options as readonly string[]).includes(s) ? (s as T) : undefined);
  return typeof or === "string" ? field(pick, or) : field((s) => pick(s) ?? or.fallback, "");
}

/** The id of the record the form is about, from a hidden field. */
export const id = () => required("This page is out of date. Reload it and try again.");

/** A posted value from a raw form, trimmed; "" when missing. For editors with numbered rows. */
export const posted = (f: FormData, key: string) => {
  const v = f.get(key);
  return typeof v === "string" ? v.trim() : "";
};
