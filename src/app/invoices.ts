import { billsVisits, changeInvoiceStatus, checkNewInvoice, nextInvoiceNumber, refuse, readyToInvoice, type InvoiceStatusTarget, type IsoDate } from "@/core";
import type { Owner } from "./book";
import { loadSchedule } from "./contracts";
import { findJob } from "./find";
import { newId, StoreClash, type NewRow, type Store } from "./store";

export type InvoiceValues = Omit<NewRow<"invoices">, "id" | "number" | "status" | "jobId" | "contractId">;

/**
 * Add a draft Invoice to a Job or a Contract, numbered next. The business logic refuses a kind
 * it doesn't take, and Visits no longer ready to invoice (such as a second click).
 */
export async function createInvoice(store: Store, owner: Owner, values: InvoiceValues, today: IsoDate) {
  if ("jobId" in owner) {
    checkNewInvoice(await findJob(store, owner.jobId), values, []);
  } else {
    const { contract, schedule, skipped } = await loadSchedule(store, owner.contractId);
    const invoices = await store.find("invoices", { contractId: owner.contractId });
    const ready =
      contract.perVisitPence && billsVisits(contract.stage)
        ? readyToInvoice({ schedule, skipped, perVisitPence: contract.perVisitPence, billing: contract.billing }, invoices, today)
        : [];
    checkNewInvoice(contract, values, ready);
  }
  const ids = "jobId" in owner ? { jobId: owner.jobId, contractId: null } : { jobId: null, contractId: owner.contractId };
  // Two Invoices made at once can take the same number; the second tries once more.
  for (let attempt = 0; ; attempt++) {
    const { invoices } = await store.load(["invoices"]);
    const id = newId();
    try {
      await store.commit([{ insert: "invoices", row: { ...values, ...ids, id, number: nextInvoiceNumber(invoices.map((i) => i.number)), status: "draft" } }]);
      return { id };
    } catch (e) {
      if (attempt > 0 || !(e instanceof StoreClash)) throw e;
    }
  }
}

/** Change an Invoice's status. With an owner, only an Invoice of that Job or Contract can change. */
export async function setInvoiceStatus(store: Store, id: string, status: InvoiceStatusTarget, on: IsoDate, owner?: Owner) {
  const [inv] = await store.find("invoices", { id, ...owner });
  if (!inv) refuse("That invoice no longer exists.");
  await store.commit([{ update: "invoices", where: { id }, set: changeInvoiceStatus(inv, status, on) }]);
}
