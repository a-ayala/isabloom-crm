import type { BinderEntry } from "@/core";
import { INVOICE_KIND_LABEL, longDate, money, shortDate } from "@/lib/format";

/**
 * Where an Entry opens, and the title and line it is listed under, in the binder and in the
 * Entries beside an open one. The Proposal is titled by the Couple's Value, its total.
 */
export function entryLook(entry: BinderEntry, coupleId: string, valuePence: number | null): { href: string; title: string; line: string } {
  const changed = `Changed ${shortDate(entry.updatedAt.slice(0, 10))}`;
  switch (entry.kind) {
    case "enquiry":
      return { href: `/enquiries/${entry.id}`, title: "Their enquiry", line: `Received ${longDate(entry.createdAt.slice(0, 10))}` };
    case "note":
      return { href: `/notes/${entry.id}`, title: entry.title, line: changed };
    case "proposal":
      return { href: `/proposals/${entry.id}`, title: valuePence != null ? money(valuePence) : "Proposal", line: changed };
    case "invoice":
      return { href: `/invoices/${entry.id}`, title: `${INVOICE_KIND_LABEL[entry.invoiceKind]} · ${money(entry.amountPence)}`, line: entry.number };
    case "day":
      return { href: `/couples/${coupleId}/day`, title: "The day", line: entry.ceremonyTime ? `Ceremony ${entry.ceremonyTime}` : "Times and contacts" };
    case "link":
      return { href: `/links/${entry.id}`, title: entry.title, line: new URL(entry.url).hostname.replace(/^www\./, "") };
  }
}
