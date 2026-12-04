import type { APIRoute } from "astro";
import { invoicePdfName } from "@/core";
import { files } from "@/lib/files";
import { store } from "@/lib/store";

/** The PDF kept with a Wedding invoice, named by the couple and the invoice number. */
export const GET: APIRoute = async ({ params }) => {
  const [invoice] = await store().find("invoices", { id: params.id! });
  const file = invoice?.pdfKey ? await files().get(invoice.pdfKey) : null;
  if (!invoice || !file) return new Response("Not found", { status: 404 });
  const name = invoicePdfName(invoice.label, invoice.number);
  return new Response(file.body, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${name.replace(/[^\x20-\x7e]|"/g, "")}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    },
  });
};
