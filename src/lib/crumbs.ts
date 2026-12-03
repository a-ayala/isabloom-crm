import type { Folder } from "@/core";
import { FOLDER_LABEL } from "./format";

export type Crumb = { href: string; label: string };

/** Where a Couple's binder is filed, for breadcrumbs: Studio / its Folder / the Couple, then whatever is open inside it. */
export function binderCrumbs(c: { id: string; names: string; folder: Folder }, ...inside: Crumb[]): Crumb[] {
  return [{ href: "/", label: "Studio" }, { href: `/folders/${c.folder}`, label: FOLDER_LABEL[c.folder] }, { href: `/couples/${c.id}`, label: c.names }, ...inside];
}
