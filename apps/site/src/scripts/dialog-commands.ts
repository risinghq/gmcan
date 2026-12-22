/** Runs `command="show-modal"` and `command="close"` in browsers that do not know them yet. */
export function openWithCommands(dialog: HTMLDialogElement): void {
  if ("command" in HTMLButtonElement.prototype) return;

  for (const button of document.querySelectorAll(`[commandfor="${dialog.id}"]`)) {
    const opens = button.getAttribute("command") === "show-modal";
    button.addEventListener("click", () => (opens ? dialog.showModal() : dialog.close()));
  }
}
