import { refuse } from "./refusal";

/** A label and value the Florist adds to a Wedding's Day details herself. */
export interface CustomDetail {
  label: string;
  value: string;
}

/** The Custom details to keep from what the Florist entered: trimmed, blank rows dropped. */
export function readCustomDetails(rows: readonly CustomDetail[]): CustomDetail[] {
  return rows
    .map((r) => ({ label: r.label.trim(), value: r.value.trim() }))
    .filter((r) => r.label || r.value)
    .map((r) => (r.label ? r : refuse(`Give "${r.value}" a label.`)));
}
