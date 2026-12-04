import { checkPhotoFile, photoName, readTags } from "@/core";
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

/**
 * Add photos to the Gallery, named from their files. Every file is checked before any is kept,
 * so a wrong one in the batch keeps none.
 */
export async function addPhotos(store: Store, files: Files, uploads: readonly PhotoUpload[]): Promise<{ ids: string[] }> {
  if (uploads.length === 0) return { ids: [] };
  for (const u of uploads) checkPhotoFile(u);
  const rows = [];
  for (const u of uploads) {
    const id = newId();
    const key = `photos/${id}`;
    await files.put(key, await u.arrayBuffer(), u.type);
    rows.push({ id, name: photoName(u.name), tags: [], key, contentType: u.type, bytes: u.size });
  }
  await store.commit(rows.map((row) => ({ insert: "photos" as const, row })));
  return { ids: rows.map((r) => r.id) };
}

/** Rename a Photo and set its Tags, typed with commas. */
export async function updatePhoto(store: Store, id: string, values: { name: string; tags: string }) {
  await one(store, "photos", { id }, "That photo is no longer in the gallery.");
  const name = values.name.trim().replace(/\s+/g, " ");
  await store.commit([{ update: "photos", where: { id }, set: { name: name || "Photo", tags: readTags(values.tags) } }]);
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
