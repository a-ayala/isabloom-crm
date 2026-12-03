import type { Folder } from "@/core";

/** Each Folder's colour: the face of the folder, and its darker tab. Written out so Tailwind sees the classes. */
export const FOLDER_FACE: Record<Folder, string> = {
  enquiry: "bg-folder-enquiry",
  consultation: "bg-folder-consultation",
  proposal: "bg-folder-proposal",
  booked: "bg-folder-booked",
  done: "bg-folder-done",
};

export const FOLDER_TAB: Record<Folder, string> = {
  enquiry: "bg-folder-enquiry-tab",
  consultation: "bg-folder-consultation-tab",
  proposal: "bg-folder-proposal-tab",
  booked: "bg-folder-booked-tab",
  done: "bg-folder-done-tab",
};
