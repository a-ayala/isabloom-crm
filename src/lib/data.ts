import { env } from "cloudflare:workers";
import { d1Store } from "@/adapters/d1";
import * as app from "@/app";
import type { Store } from "@/app";

/**
 * The use cases bound to this Worker's D1 database, for pages that still post to themselves.
 * Pages move to Astro Actions next, which call the use cases in src/app with the store directly.
 */
export const store = (): Store => d1Store(env.DB);

const bound =
  <A extends unknown[], R>(f: (store: Store, ...args: A) => R) =>
  (...args: A) =>
    f(store(), ...args);

export type {
  Book,
  Client,
  Consultation,
  Contract,
  ContractRow,
  DayPlan,
  Invoice,
  InvoiceKind,
  InvoiceStatus,
  Job,
  JobRow,
  Owner,
  Proposal,
  Quote,
  TimeOffRow,
  Venue,
} from "@/app";
export { owns, revenueOf } from "@/app";

export const loadAll = bound(app.loadBook);
export const createClient = bound(app.createClient);
export const updateClient = bound(app.updateClient);
export const archiveClient = bound(app.archiveClient);
export const restoreClient = bound(app.restoreClient);
export const createJob = bound(app.createJob);
export const updateJob = bound(app.updateJob);
export const setStage = bound(app.setStage);
export const loseJob = bound(app.loseJob);
export const reopenJob = bound(app.reopenJob);
export const archiveJob = bound(app.archiveJob);
export const restoreJob = bound(app.restoreJob);
export const saveDayPlan = bound(app.saveDayPlan);
export const createContract = bound(app.createContract);
export const updateContract = bound(app.updateContract);
export const setContractStage = bound(app.setContractStage);
export const loseContract = bound(app.loseContract);
export const reopenContract = bound(app.reopenContract);
export const archiveContract = bound(app.archiveContract);
export const restoreContract = bound(app.restoreContract);
export const addPause = bound(app.addPause);
export const deletePause = bound(app.deletePause);
export const moveVisit = bound(app.moveVisit);
export const toggleSkippedVisit = bound(app.toggleSkippedVisit);
export const createInvoice = bound(app.createInvoice);
export const setInvoiceStatus = bound(app.setInvoiceStatus);
export const createProposal = bound(app.createProposal);
export const updateProposal = bound(app.updateProposal);
export const createQuote = bound(app.createQuote);
export const findQuote = bound(app.findQuote);
export const updateQuote = bound(app.updateQuote);
export const deleteQuote = bound(app.deleteQuote);
export const createConsultation = bound(app.createConsultation);
export const addConsultation = bound(app.addConsultation);
export const updateConsultation = bound(app.updateConsultation);
export const deleteConsultation = bound(app.deleteConsultation);
export const addTimeOff = bound(app.addTimeOff);
export const deleteTimeOff = bound(app.deleteTimeOff);
export const getSettings = bound(app.getSettings);
export const saveSettings = bound(app.saveSettings);
