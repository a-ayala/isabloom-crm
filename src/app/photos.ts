import { checkPhotoFile, photoName, readAlbumName, readTags } from "@/core";
import { one } from "./find";
import { newId, type Store } from "./store";

/**
 * The files port: where the CRM keeps files, the Gallery's photos and the PDFs it makes (R2 in
 * the app, src/adapters/r2-files.ts; memory in tests, src/adapters/memory-files.ts).
 */
export interface Files {
  put(key: string, body: ArrayBuffer, contentType: string): Promise<void>;
  get(key: string): Promise<{ body: ReadableStream | ArrayBuffer; contentType: string } | null>;
  delete(key: string): Promise<void>;
}

/** A file as the gallery's form posts it. */
export interface PhotoUpload {
  name: string;
  type: string;
  size: number;
  arrayBuffer(): Promise<ArrayBuffer>;
}

/** The Album a Photo goes in: none for "" or null, else one that still exists. */
async function albumFor(store: Store, albumId: string | null | undefined): Promise<string | null> {
  if (!albumId) return null;
  await one(store, "photoAlbums", { id: albumId }, "That album is no longer in the gallery.");
  return albumId;
}

/**
 * Add photos to the Gallery, named from their files, into an Album or none. Every file is checked
 * before any is kept, so a wrong one in the batch keeps none.
 */
export async function addPhotos(
  store: Store,
  files: Files,
  uploads: readonly PhotoUpload[],
  albumId?: string | null,
): Promise<{ ids: string[]; photos: { id: string; name: string }[] }> {
  if (uploads.length === 0) return { ids: [], photos: [] };
  for (const u of uploads) checkPhotoFile(u);
  const album = await albumFor(store, albumId);
  const rows = [];
  for (const u of uploads) {
    const id = newId();
    const key = `photos/${id}`;
    await files.put(key, await u.arrayBuffer(), u.type);
    rows.push({ id, name: photoName(u.name), tags: [], key, contentType: u.type, bytes: u.size, albumId: album });
  }
  await store.commit(rows.map((row) => ({ insert: "photos" as const, row })));
  return { ids: rows.map((r) => r.id), photos: rows.map((r) => ({ id: r.id, name: r.name })) };
}

/** Rename a Photo, set its Tags (typed with commas) and, when given, the Album it is in ("" for none). */
export async function updatePhoto(store: Store, id: string, values: { name: string; tags: string; albumId?: string | undefined }) {
  await one(store, "photos", { id }, "That photo is no longer in the gallery.");
  const name = values.name.trim().replace(/\s+/g, " ");
  const album = values.albumId === undefined ? {} : { albumId: await albumFor(store, values.albumId) };
  await store.commit([{ update: "photos", where: { id }, set: { name: name || "Photo", tags: readTags(values.tags), ...album } }]);
}

/** Make a new, empty Album. */
export async function addAlbum(store: Store, rawName: string): Promise<{ id: string }> {
  const name = readAlbumName(rawName, await store.find("photoAlbums", {}));
  const id = newId();
  await store.commit([{ insert: "photoAlbums", row: { id, name } }]);
  return { id };
}

/** Rename an Album. */
export async function renameAlbum(store: Store, id: string, rawName: string) {
  await one(store, "photoAlbums", { id }, "That album is no longer in the gallery.");
  const others = (await store.find("photoAlbums", {})).filter((a) => a.id !== id);
  await store.commit([{ update: "photoAlbums", where: { id }, set: { name: readAlbumName(rawName, others) } }]);
}

/** Take an Album away. Its Photos stay in the Gallery, in no Album. */
export async function removeAlbum(store: Store, id: string) {
  await one(store, "photoAlbums", { id }, "That album is no longer in the gallery.");
  await store.commit([
    { update: "photos", where: { albumId: id }, set: { albumId: null } },
    { delete: "photoAlbums", where: { id } },
  ]);
}

/** Take a Photo out of the Gallery, and its file with it. */
export async function removePhoto(store: Store, files: Files, id: string) {
  const photo = await one(store, "photos", { id }, "That photo is no longer in the gallery.");
  await store.commit([{ delete: "photos", where: { id } }]);
  await files.delete(photo.key);
}

/** A Photo's file, to show it. */
export async function photoFile(store: Store, files: Files, id: string) {
  const [photo] = await store.find("photos", { id });
  return photo ? files.get(photo.key) : null;
}
