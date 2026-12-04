import { describe, expect, it } from "vitest";
import { checkPhotoFile, galleryAlbums, galleryPhotos, galleryTags, inGallery, photoName, readAlbumName, readTags } from "./index";

describe("photos in the gallery", () => {
  it("are named from their file until she renames them", () => {
    expect(photoName("peony-bridal_bouquet 2.JPG")).toBe("Peony bridal bouquet 2");
    expect(photoName("IMG_2041.jpeg")).toBe("IMG 2041");
    expect(photoName(".jpg")).toBe("Photo");
  });

  it("take tags typed with commas, kept lower-case and once each", () => {
    expect(readTags(" Bouquet, peony ,, bouquet, Bridal Party ")).toEqual(["bouquet", "peony", "bridal party"]);
    expect(readTags("")).toEqual([]);
  });

  it("refuse a tag that is too long to read on a chip", () => {
    expect(() => readTags("a".repeat(41))).toThrow("Keep each tag under 40 letters.");
  });

  it("take JPEG, PNG and WebP photos up to 15 MB, and nothing else", () => {
    expect(() => checkPhotoFile({ name: "a.jpg", type: "image/jpeg", size: 2_000_000 })).not.toThrow();
    expect(() => checkPhotoFile({ name: "plan.pdf", type: "application/pdf", size: 1000 })).toThrow('"plan.pdf" isn\'t a photo. Add JPEG, PNG or WebP photos.');
    expect(() => checkPhotoFile({ name: "big.png", type: "image/png", size: 16_000_000 })).toThrow('"big.png" is too big. Add photos under 15 MB.');
  });

  it("list every tag with how many photos have it, most used first", () => {
    const photos = [{ tags: ["bouquet", "peony"] }, { tags: ["bouquet"] }, { tags: ["arch"] }];
    expect(galleryTags(photos)).toEqual([
      { tag: "bouquet", count: 2 },
      { tag: "arch", count: 1 },
      { tag: "peony", count: 1 },
    ]);
  });

  it("can be narrowed to a tag, or to words in their name or tags", () => {
    const peony = { name: "Blush peony bouquet", tags: ["bouquet", "peony"] };
    const arch = { name: "Meadow arch", tags: ["ceremony"] };
    expect([peony, arch].filter((p) => inGallery(p, { tag: "peony" }))).toEqual([peony]);
    expect([peony, arch].filter((p) => inGallery(p, { search: "MEADOW" }))).toEqual([arch]);
    expect([peony, arch].filter((p) => inGallery(p, { search: "ceremony" }))).toEqual([arch]);
    expect([peony, arch].filter((p) => inGallery(p, {}))).toEqual([peony, arch]);
  });
});

describe("albums in the gallery", () => {
  it("are named once each, tidied, whatever the case", () => {
    expect(readAlbumName("  Bridal   bouquets ", [{ name: "Flowers" }])).toBe("Bridal bouquets");
    expect(() => readAlbumName("flowers", [{ name: "Flowers" }])).toThrow('There\'s already an album called "flowers".');
    expect(() => readAlbumName("  ", [])).toThrow("Give the album a name.");
    expect(() => readAlbumName("x".repeat(41), [])).toThrow("under 40 letters");
  });

  it("are listed A to Z with how many photos each holds and the newest as the cover", () => {
    const albums = [{ id: "c", name: "Ceremonies" }, { id: "b", name: "Buttonholes" }];
    const photos = [
      { id: "p1", albumId: "c", createdAt: "2026-01-01" },
      { id: "p2", albumId: "c", createdAt: "2026-02-01" },
      { id: "p3", albumId: null, createdAt: "2026-03-01" },
    ];
    expect(galleryAlbums(albums, photos)).toEqual([
      { id: "b", name: "Buttonholes", count: 0, coverId: null },
      { id: "c", name: "Ceremonies", count: 2, coverId: "p2" },
    ]);
  });
});

describe("what a gallery page shows", () => {
  const photos = [
    { name: "Arch", tags: ["ceremony"], albumId: "c" },
    { name: "Peony", tags: ["bouquet"], albumId: null },
  ];
  it("shows the photos in no album at the top, and an album's own inside it", () => {
    expect(galleryPhotos(photos, { albumId: null })).toEqual({ photos: [photos[1]], finding: false });
    expect(galleryPhotos(photos, { albumId: "c" }).photos).toEqual([photos[0]]);
  });
  it("finds by tag or words in every album", () => {
    expect(galleryPhotos(photos, { albumId: null, tag: "ceremony" })).toEqual({ photos: [photos[0]], finding: true });
    expect(galleryPhotos(photos, { albumId: "c", search: "peo" }).photos).toEqual([photos[1]]);
  });
});
