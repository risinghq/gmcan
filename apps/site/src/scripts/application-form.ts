/**
 * Shows the wording of the chosen profile and stops a second send.
 * Without this script the server answers with the wording of the profile that was sent.
 */
export function startApplicationForm(form: HTMLFormElement): void {
  const affiliation = form.querySelector("[data-affiliation-label]");
  const help = form.querySelector("[data-message-help]");
  const submit = form.querySelector<HTMLButtonElement>("button[type=submit]");

  const showProfile = () => {
    const chosen = form.querySelector<HTMLInputElement>("input[name=profile]:checked");
    if (!chosen || !affiliation || !help) return;
    affiliation.textContent = chosen.dataset["affiliation"] ?? "";
    help.textContent = chosen.dataset["help"] ?? "";
  };

  form.addEventListener("change", showProfile);
  form.addEventListener("submit", () => {
    if (submit) submit.disabled = true;
  });
  // Going back can restore the page as it was left: another profile checked, or the button disabled.
  addEventListener("pageshow", () => {
    if (submit) submit.disabled = false;
    showProfile();
  });
}
