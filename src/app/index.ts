/**
 * The use cases: each loads what it needs through the store port, asks the core's rules,
 * and commits the changes in one go. Pages and actions call these; nothing here knows D1.
 */
export * from "./book";
export * from "./clients";
export * from "./consultations";
export * from "./contracts";
export * from "./invoices";
export * from "./jobs";
export * from "./proposals";
export * from "./quotes";
export * from "./settings";
export * from "./time-off";
export { newId, StoreClash, type Change, type Store } from "./store";
