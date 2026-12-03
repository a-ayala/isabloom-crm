import { isLost, type IsoDate, type Stage } from "@/core";
import { FOLDER_LABEL } from "./format";

export type Crumb = { href: string; label: string };

/** Where a Wedding's folder is filed, for breadcrumbs: Studio / its Folder (or Lost) / the Wedding, then whatever is open inside it. */
export function folderCrumbs(w: { id: string; title: string; stage: Stage; lostOn: IsoDate | null }, ...inside: Crumb[]): Crumb[] {
  const folder = isLost(w) ? { href: "/weddings?filter=lost", label: "Lost" } : { href: `/folders/${w.stage}`, label: FOLDER_LABEL[w.stage] };
  return [{ href: "/", label: "Studio" }, folder, { href: `/weddings/${w.id}`, label: w.title }, ...inside];
}
