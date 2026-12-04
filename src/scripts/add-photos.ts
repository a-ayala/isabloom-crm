// Adding Photos to the Gallery from the browser, used by the Gallery page and the proposal's
// photo picker. Each photo is shrunk to 2000 pixels on the long side, then sent on its own, so
// any number can be added at once without one request growing too large.
import { actions } from "astro:actions";

const MAX = 2000;

/** A photo shrunk to 2000 pixels on the long side, as a JPEG. One already small enough goes as it is. */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;
  const scale = Math.min(1, MAX / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size < 1_500_000) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
  return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
}

export type Added = { id: string; name: string };

/**
 * Add the files to the Gallery, into the Album given ("" for none), one at a time. `progress`
 * hears before each one. Returns the Photos added and, if any file was refused, what was said.
 */
export async function addPhotos(
  files: readonly File[],
  albumId: string,
  progress: (done: number, of: number) => void,
): Promise<{ added: Added[]; problems: string[] }> {
  const added: Added[] = [];
  const problems: string[] = [];
  for (const [i, file] of files.entries()) {
    progress(i, files.length);
    const body = new FormData();
    body.append("photos", await shrink(file));
    body.append("albumId", albumId);
    const { data, error } = await actions.gallery.add(body);
    if (error) problems.push(`${file.name}: ${error.message}`);
    else added.push(...((data as { photos?: Added[] }).photos ?? []));
  }
  progress(files.length, files.length);
  return { added, problems };
}

/** What to tell her once photos are added: the notice, and an error naming any that weren't. */
export function addedWords(added: number, of: number, problems: readonly string[]): { notice: string | null; error: string | null } {
  const notice = added === 0 ? null : added === 1 ? "Photo added. Give it a name and tags." : `${added} photos added. Give them names and tags.`;
  const error = problems.length === 0 ? null : `${of - added} of ${of} photos weren't added. ${problems.join(" ")}`;
  return { notice, error };
}
