/** Small helpers for reading HTML form posts. */
export const str = (f: FormData, key: string) => {
  const v = f.get(key);
  return typeof v === "string" ? v.trim() : "";
};
export const optional = (f: FormData, key: string) => str(f, key) || null;

/** "1,200.50" or "£1200" to pence. Returns null when blank or not a valid amount. */
export const pence = (f: FormData, key: string): number | null => {
  const raw = str(f, key).replace(/[£,\s]/g, "");
  if (!raw) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  return Math.round(Number(raw) * 100);
};

export const isoDate = (f: FormData, key: string) => {
  const v = str(f, key);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
};

export function oneOf<T extends string>(f: FormData, key: string, options: readonly T[]): T | null {
  const v = str(f, key);
  return (options as readonly string[]).includes(v) ? (v as T) : null;
}
