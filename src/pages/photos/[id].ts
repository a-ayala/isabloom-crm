import type { APIRoute } from "astro";
import { photoFile } from "@/app";
import { photoFiles } from "@/lib/photos";
import { store } from "@/lib/store";

/** A Gallery photo's file, for the gallery, the proposal editor and the Proposal pages. */
export const GET: APIRoute = async ({ params }) => {
  const file = await photoFile(store(), photoFiles(), params.id!);
  if (!file) return new Response("Not found", { status: 404 });
  // A photo's file never changes under its id, so the browser may keep it.
  return new Response(file.body, { headers: { "content-type": file.contentType, "cache-control": "private, max-age=31536000, immutable" } });
};
