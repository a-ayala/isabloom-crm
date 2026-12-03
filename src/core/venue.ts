/**
 * A Venue's name folded for matching: case, extra spaces and a leading "the" don't make a
 * different Venue. "The Grove Hotel " and "grove hotel" are the same place.
 * Migration 0004 backfilled keys with lower(trim(name)); the next save of those Jobs uses this.
 */
export function venueKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ").replace(/^the /, "");
}

/** The tidy name to keep for a newly typed Venue, or null when nothing was typed. */
export function venueName(typed: string): string | null {
  const name = typed.trim().replace(/\s+/g, " ");
  return name || null;
}
