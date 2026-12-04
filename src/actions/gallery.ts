import { z } from "astro/zod";
import { addPhotos, removePhoto, updatePhoto, type PhotoUpload } from "@/app";
import { photoFiles } from "@/lib/photos";
import { store } from "@/lib/store";
import { id, text } from "./fields";
import { formAction, rawFormAction } from "./run";

export const gallery = {
  /** Add the photos chosen, already shrunk in the browser. */
  add: rawFormAction(async (f) => {
    const uploads = f.getAll("photos").filter((v): v is File => typeof v !== "string" && v.size > 0) as PhotoUpload[];
    const { ids } = await addPhotos(store(), photoFiles(), uploads);
    return { notice: ids.length === 0 ? "Choose a photo to add." : ids.length === 1 ? "Photo added. Give it a name and tags." : `${ids.length} photos added. Give them names and tags.` };
  }),

  update: formAction(z.object({ photoId: id(), name: text(), tags: text() }), async (v) => {
    await updatePhoto(store(), v.photoId, v);
    return { notice: "Photo saved." };
  }),

  remove: formAction(z.object({ photoId: id() }), async (v) => {
    await removePhoto(store(), photoFiles(), v.photoId);
    return { notice: "Photo taken out of the gallery." };
  }),
};
