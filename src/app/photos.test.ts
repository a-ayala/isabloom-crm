import { describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import { memoryFiles } from "@/adapters/memory-files";
import { addAlbum, addPhotos, removeAlbum, removePhoto, renameAlbum, updatePhoto } from "./index";

const file = (name: string, type = "image/jpeg", size = 1000) => ({ name, type, size, arrayBuffer: async () => new ArrayBuffer(size) });

describe("the gallery", () => {
  it("keeps each photo's file and names it from the file", async () => {
    const store = memoryStore();
    const files = memoryFiles();
    const { ids } = await addPhotos(store, files, [file("blush-peony_bouquet.jpg"), file("arch.png", "image/png")]);
    const photos = await store.find("photos", {});
    expect(photos.map((p) => [p.name, p.tags, p.contentType])).toEqual([
      ["Blush peony bouquet", [], "image/jpeg"],
      ["Arch", [], "image/png"],
    ]);
    expect(files.keys()).toEqual(ids.map((id) => `photos/${id}`));
  });

  it("keeps none of a batch when one file isn't a photo", async () => {
    const store = memoryStore();
    const files = memoryFiles();
    await expect(addPhotos(store, files, [file("a.jpg"), file("notes.pdf", "application/pdf")])).rejects.toThrow("isn't a photo");
    expect(await store.find("photos", {})).toEqual([]);
    expect(files.keys()).toEqual([]);
  });

  it("renames a photo and sets its tags", async () => {
    const store = memoryStore();
    const { ids } = await addPhotos(store, memoryFiles(), [file("IMG_1.jpg")]);
    await updatePhoto(store, ids[0]!, { name: " Garden rose  buttonhole ", tags: "Buttonhole, rose" });
    const [photo] = await store.find("photos", {});
    expect([photo!.name, photo!.tags]).toEqual(["Garden rose buttonhole", ["buttonhole", "rose"]]);
  });

  it("takes a photo and its file out of the gallery", async () => {
    const store = memoryStore();
    const files = memoryFiles();
    const { ids } = await addPhotos(store, files, [file("a.jpg")]);
    await removePhoto(store, files, ids[0]!);
    expect(await store.find("photos", {})).toEqual([]);
    expect(files.keys()).toEqual([]);
  });

  it("files photos in an album as they are added, and moves them between albums", async () => {
    const store = memoryStore();
    const flowers = await addAlbum(store, "Flowers");
    const buttonholes = await addAlbum(store, "Buttonholes");
    const { ids, photos } = await addPhotos(store, memoryFiles(), [file("dahlia.jpg")], flowers.id);
    expect(photos).toEqual([{ id: ids[0], name: "Dahlia" }]);
    expect((await store.find("photos", {}))[0]!.albumId).toBe(flowers.id);
    await updatePhoto(store, ids[0]!, { name: "Dahlia", tags: "", albumId: buttonholes.id });
    expect((await store.find("photos", {}))[0]!.albumId).toBe(buttonholes.id);
    await updatePhoto(store, ids[0]!, { name: "Dahlia", tags: "", albumId: "" });
    expect((await store.find("photos", {}))[0]!.albumId).toBeNull();
  });

  it("refuses a second album of the same name, and renames one", async () => {
    const store = memoryStore();
    const { id } = await addAlbum(store, "Flowers");
    await expect(addAlbum(store, "flowers")).rejects.toThrow("already an album");
    await renameAlbum(store, id, "Flowers we grow");
    await renameAlbum(store, id, "flowers we grow");
    expect((await store.find("photoAlbums", {})).map((a) => a.name)).toEqual(["flowers we grow"]);
  });

  it("keeps an album's photos in the gallery when the album is taken away", async () => {
    const store = memoryStore();
    const { id } = await addAlbum(store, "Ceremonies");
    await addPhotos(store, memoryFiles(), [file("arch.jpg")], id);
    await removeAlbum(store, id);
    expect(await store.find("photoAlbums", {})).toEqual([]);
    expect((await store.find("photos", {})).map((p) => [p.name, p.albumId])).toEqual([["Arch", null]]);
  });
});
