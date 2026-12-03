import type { Folder, EntryKind } from "@/core";

/** Each Folder's colour: the face of the folder, and its darker tab. Written out so Tailwind sees the classes. */
export const FOLDER_FACE: Record<Folder, string> = {
  enquiries: "bg-folder-enquiries",
  prospect: "bg-folder-prospect",
  booked: "bg-folder-booked",
  done: "bg-folder-done",
  lost: "bg-folder-lost",
};

export const FOLDER_TAB: Record<Folder, string> = {
  enquiries: "bg-folder-enquiries-tab",
  prospect: "bg-folder-prospect-tab",
  booked: "bg-folder-booked-tab",
  done: "bg-folder-done-tab",
  lost: "bg-folder-lost-tab",
};

/** The band across the top of each kind of Entry, so a kind is known at a glance in the binder and when opened. */
export const ENTRY_BAND: Record<EntryKind, string> = {
  enquiry: "bg-folder-enquiries-tab",
  note: "bg-folder-done-tab",
  proposal: "bg-folder-prospect-tab",
  invoice: "bg-folder-booked-tab",
  day: "bg-secondary",
  link: "bg-folder-lost-tab",
};
