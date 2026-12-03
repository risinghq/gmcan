import { Dialog } from "@angular/cdk/dialog";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, describe, expect, it } from "vitest";

import { confirmAction } from "./confirm-dialog.component";

const DATA = { title: "Eliminar noticia", text: "No se puede deshacer", confirm: "Sí, eliminar", dismiss: "No" };

async function ask(): Promise<{ answer: Promise<boolean>; pane: HTMLElement }> {
  const answer = confirmAction(TestBed.inject(Dialog), DATA);
  await TestBed.inject(ApplicationRef).whenStable();
  return { answer, pane: document.querySelector("[role=alertdialog]") as HTMLElement };
}

const button = (pane: HTMLElement, label: string) =>
  [...pane.querySelectorAll("button")].find((node) => node.textContent?.trim() === label) as HTMLButtonElement;

describe("confirmAction", () => {
  afterEach(() => TestBed.inject(Dialog).closeAll());

  it("resolves true on the confirm action", async () => {
    const { answer, pane } = await ask();

    button(pane, "Sí, eliminar").click();

    expect(await answer).toBe(true);
  });

  it("resolves false on the dismiss action", async () => {
    const { answer, pane } = await ask();

    button(pane, "No").click();

    expect(await answer).toBe(false);
  });

  it("resolves false on Escape", async () => {
    const { answer, pane } = await ask();

    pane.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", keyCode: 27, bubbles: true }));

    expect(await answer).toBe(false);
  });
});
