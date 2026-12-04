import { z } from "astro/zod";
import { addAlbum, addPhotos, removeAlbum, removePhoto, renameAlbum, updatePhoto, type PhotoUpload } from "@/app";
import { files } from "@/lib/files";
import { store } from "@/lib/store";
import { id, text } from "./fields";
import { formAction, rawFormAction } from "./run";

export const gallery = {
  /**
   * Add the photos posted, already shrunk in the browser, into the Album named (or none). The
   * gallery and the proposal's photo picker send one photo at a time and use the photos returned.
   */
  add: rawFormAction(async (f) => {
    const uploads = f.getAll("photos").filter((v): v is File => typeof v !== "string" && v.size > 0) as PhotoUpload[];
    const albumId = String(f.get("albumId") ?? "");
    const { ids, photos } = await addPhotos(store(), files(), uploads, albumId);
    return {
      photos,
      notice: ids.length === 0 ? "Choose a photo to add." : ids.length === 1 ? "Photo added. Give it a name and tags." : `${ids.length} photos added. Give them names and tags.`,
    };
  }),

  update: formAction(z.object({ photoId: id(), name: text(), tags: text(), albumId: text() }), async (v) => {
    await updatePhoto(store(), v.photoId, v);
    return { notice: "Photo saved." };
  }),

  remove: formAction(z.object({ photoId: id() }), async (v) => {
    await removePhoto(store(), files(), v.photoId);
    return { notice: "Photo taken out of the gallery." };
  }),

  addAlbum: formAction(z.object({ name: text() }), async (v) => {
    const { id } = await addAlbum(store(), v.name);
    return { to: `/gallery?album=${id}`, notice: "Album made. Add photos to it, or move them in from the gallery." };
  }),

  renameAlbum: formAction(z.object({ albumId: id(), name: text() }), async (v) => {
    await renameAlbum(store(), v.albumId, v.name);
    return { notice: "Album renamed." };
  }),

  removeAlbum: formAction(z.object({ albumId: id() }), async (v) => {
    await removeAlbum(store(), v.albumId);
    return { to: "/gallery", notice: "Album taken away. Its photos are still in the gallery." };
  }),
};
