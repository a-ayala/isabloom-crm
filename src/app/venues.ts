import { venueKey, venueName } from "@/core";
import { newId, type Change, type Store } from "./store";

/**
 * The Venue a typed name refers to: an existing one with the same key ("kew gardens " finds
 * "Kew Gardens"), or a new one to add with the write. Blank gives none. Undefined leaves it alone.
 */
export async function venueFor(store: Store, typed: string | null | undefined): Promise<{ venueId?: string | null; changes: Change[] }> {
  if (typed === undefined) return { changes: [] };
  const name = venueName(typed ?? "");
  if (!name) return { venueId: null, changes: [] };
  const key = venueKey(name);
  const [found] = await store.find("venues", { key });
  if (found) return { venueId: found.id, changes: [] };
  const id = newId();
  return { venueId: id, changes: [{ insert: "venues", row: { id, name, key } }] };
}
