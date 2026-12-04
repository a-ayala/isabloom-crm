import { refuse } from "./refusal";

/**
 * Photos in the Florist's Gallery: her own pictures of past work, flowers and ideas, each with a
 * name and Tags, picked from to illustrate a Proposal. The files are kept in R2; these are the
 * rules about them.
 */

/** Kinds of file a Photo may be: what browsers, Chrome's PDFs and phones all show. */
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
/** The largest file kept. The gallery shrinks photos before they are sent, so this is rarely reached. */
export const PHOTO_MAX_BYTES = 15_000_000;

/** A new Photo's name, from its file: "peony-bouquet_2.jpg" is "Peony bouquet 2". */
export function photoName(fileName: string): string {
  const words = fileName.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return words ? words[0]!.toUpperCase() + words.slice(1) : "Photo";
}

/** Tags as she types them, separated by commas: trimmed, lower-case and each once. */
export function readTags(raw: string): string[] {
  const tags: string[] = [];
  for (const part of raw.split(",")) {
    const tag = part.trim().replace(/\s+/g, " ").toLowerCase();
    if (!tag) continue;
    if (tag.length > 40) refuse("Keep each tag under 40 letters.");
    if (!tags.includes(tag)) tags.push(tag);
  }
  return tags;
}

/** A file offered to the gallery: refused unless it is a photo of a size worth keeping. */
export function checkPhotoFile(file: { name: string; type: string; size: number }): void {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) refuse(`"${file.name}" isn't a photo. Add JPEG, PNG or WebP photos.`);
  if (file.size > PHOTO_MAX_BYTES) refuse(`"${file.name}" is too big. Add photos under 15 MB.`);
}

/** Every tag in the gallery with how many photos have it, most used first, then A to Z. */
export function galleryTags(photos: readonly { tags: readonly string[] }[]): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of photos) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/** Whether a photo is shown for the gallery's filter: a tag, and words found in its name or tags. */
export function inGallery(photo: { name: string; tags: readonly string[] }, filter: { tag?: string | null; search?: string | null }): boolean {
  if (filter.tag && !photo.tags.includes(filter.tag)) return false;
  const words = (filter.search ?? "").trim().toLowerCase();
  if (!words) return true;
  return [photo.name.toLowerCase(), ...photo.tags].some((t) => t.includes(words));
}

/**
 * An Album's name as she types it: tidied, and refused when empty, too long, or the name of
 * another Album (in any case). `others` are the Albums it must differ from.
 */
export function readAlbumName(raw: string, others: readonly { name: string }[]): string {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) refuse("Give the album a name.");
  if (name.length > 40) refuse("Keep an album's name under 40 letters.");
  if (others.some((a) => a.name.toLowerCase() === name.toLowerCase())) refuse(`There's already an album called "${name}".`);
  return name;
}

/** The Albums as the Gallery shows them, A to Z: each with how many Photos it holds and the newest of them as its cover. */
export function galleryAlbums<A extends { id: string; name: string }>(
  albums: readonly A[],
  photos: readonly { id: string; albumId: string | null; createdAt: string }[],
): (A & { count: number; coverId: string | null })[] {
  return [...albums]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((a) => {
      const inside = photos.filter((p) => p.albumId === a.id).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
      return { ...a, count: inside.length, coverId: inside[0]?.id ?? null };
    });
}

/**
 * The Photos a Gallery page shows. A Tag or words find them in every Album; otherwise it shows
 * the Album open, or at the top, the Photos in none.
 */
export function galleryPhotos<P extends { name: string; tags: readonly string[]; albumId: string | null }>(
  photos: readonly P[],
  view: { albumId: string | null; tag?: string | null; search?: string | null },
): { photos: P[]; finding: boolean } {
  const finding = Boolean(view.tag || view.search?.trim());
  const here = finding ? photos : photos.filter((p) => p.albumId === view.albumId);
  return { photos: here.filter((p) => inGallery(p, view)), finding };
}
