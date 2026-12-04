import { describe, expect, it } from "vitest";
import { memoryStore } from "@/adapters/memory";
import { memoryPhotos } from "@/adapters/memory-photos";
import { addPhotos, removePhoto, updatePhoto } from "./index";

const file = (name: string, type = "image/jpeg", size = 1000) => ({ name, type, size, arrayBuffer: async () => new ArrayBuffer(size) });

describe("the gallery", () => {
  it("keeps each photo's file and names it from the file", async () => {
    const store = memoryStore();
    const files = memoryPhotos();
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
    const files = memoryPhotos();
    await expect(addPhotos(store, files, [file("a.jpg"), file("notes.pdf", "application/pdf")])).rejects.toThrow("isn't a photo");
    expect(await store.find("photos", {})).toEqual([]);
    expect(files.keys()).toEqual([]);
  });

  it("renames a photo and sets its tags", async () => {
    const store = memoryStore();
    const { ids } = await addPhotos(store, memoryPhotos(), [file("IMG_1.jpg")]);
    await updatePhoto(store, ids[0]!, { name: " Garden rose  buttonhole ", tags: "Buttonhole, rose" });
    const [photo] = await store.find("photos", {});
    expect([photo!.name, photo!.tags]).toEqual(["Garden rose buttonhole", ["buttonhole", "rose"]]);
  });

  it("takes a photo and its file out of the gallery", async () => {
    const store = memoryStore();
    const files = memoryPhotos();
    const { ids } = await addPhotos(store, files, [file("a.jpg")]);
    await removePhoto(store, files, ids[0]!);
    expect(await store.find("photos", {})).toEqual([]);
    expect(files.keys()).toEqual([]);
  });
});
