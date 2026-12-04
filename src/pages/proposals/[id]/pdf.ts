import type { APIRoute } from "astro";
import { proposalPdfName } from "@/core";
import { files } from "@/lib/files";
import { store } from "@/lib/store";

/** The PDF attached to a Proposal, named as she names her proposals. */
export const GET: APIRoute = async ({ params }) => {
  const [proposal] = await store().find("proposals", { id: params.id! });
  const file = proposal?.pdfKey ? await files().get(proposal.pdfKey) : null;
  if (!proposal || !file) return new Response("Not found", { status: 404 });
  const name = proposalPdfName(proposal.names, proposal.date);
  return new Response(file.body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${name.replace(/[^\x20-\x7e]|"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
};
