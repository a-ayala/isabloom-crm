// Moving Clients between Folders (ADR 0008). A Client's folder is dragged onto a Folder (on the
// Studio, a folder tab, or a tray), or a Folder is picked from its Move menu. Where it may go is
// written on it by the server (data-moves); this script only posts the matching form.

const send = (client: HTMLElement, to: string) => {
  if (!client.dataset.moves?.split(" ").includes(to)) return;
  const kind = client.dataset.clientKind;
  const form = document.querySelector<HTMLFormElement>(`[data-move-form="${kind}"]`);
  if (!form) return;
  if (kind === "wedding") {
    form.querySelector<HTMLInputElement>("[name=weddingId]")!.value = client.dataset.clientId!;
    form.querySelector<HTMLInputElement>("[name=stage]")!.value = to;
  } else {
    form.querySelector<HTMLInputElement>("[name=enquiryId]")!.value = client.dataset.clientId!;
  }
  client.classList.add("opacity-40");
  form.submit();
};

let dragged: HTMLElement | null = null;
const targets = () => document.querySelectorAll<HTMLElement>("[data-drop-folder]");
const mark = (on: boolean) =>
  targets().forEach((t) => {
    const ok = on && dragged?.dataset.moves?.split(" ").includes(t.dataset.dropFolder!);
    t.classList.toggle("is-drop-ok", !!ok);
    if (!ok) t.classList.remove("is-drop");
  });

document.addEventListener("dragstart", (e) => {
  const client = (e.target as HTMLElement).closest?.<HTMLElement>("[data-client-id][draggable]");
  if (!client) return;
  dragged = client;
  e.dataTransfer?.setData("text/plain", client.dataset.client ?? "");
  if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
  requestAnimationFrame(() => client.classList.add("opacity-40"));
  mark(true);
});
document.addEventListener("dragend", () => {
  dragged?.classList.remove("opacity-40");
  dragged = null;
  mark(false);
});
document.addEventListener("dragover", (e) => {
  const t = (e.target as HTMLElement).closest?.<HTMLElement>("[data-drop-folder]");
  if (!dragged || !t || !t.classList.contains("is-drop-ok")) return;
  e.preventDefault();
  targets().forEach((x) => x.classList.toggle("is-drop", x === t));
});
document.addEventListener("dragleave", (e) => {
  const t = (e.target as HTMLElement).closest?.<HTMLElement>("[data-drop-folder]");
  if (t && !t.contains(e.relatedTarget as Node)) t.classList.remove("is-drop");
});
document.addEventListener("drop", (e) => {
  const t = (e.target as HTMLElement).closest?.<HTMLElement>("[data-drop-folder]");
  if (!dragged || !t) return;
  e.preventDefault();
  send(dragged, t.dataset.dropFolder!);
});

// The Move menu: the same move, for a keyboard, a screen reader or a touch screen.
document.addEventListener("click", (e) => {
  const button = (e.target as HTMLElement).closest?.<HTMLElement>("[data-move-to]");
  if (button) {
    const client = button.closest<HTMLElement>("[data-client-id]");
    if (client) send(client, button.dataset.moveTo!);
    return;
  }
  document.querySelectorAll<HTMLDetailsElement>("details[data-move-menu][open]").forEach((d) => {
    if (!d.contains(e.target as Node)) d.open = false;
  });
});
