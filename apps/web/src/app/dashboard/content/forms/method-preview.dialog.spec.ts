import { provideHttpClient } from "@angular/common/http";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { MatDialog } from "@angular/material/dialog";
import { provideRouter } from "@angular/router";
import type { PublicMethod } from "@gmcan/contracts/public";
import { firstValueFrom } from "rxjs";
import { describe, expect, it } from "vitest";

import { MethodPreviewDialog } from "./method-preview.dialog";

const DRAFT: PublicMethod = {
  id: 0,
  name: "Dinámica molecular",
  summary: "Simulación de trayectorias atómicas.",
  description: "<p>Fundamento</p>",
  asset: null,
  glyph: null,
  lines: [],
  software: [{ id: 1, name: "GROMACS" }],
};

describe("MethodPreviewDialog", () => {
  it("shows the draft as the public entry and closes from its header", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient()] });
    const ref = TestBed.inject(MatDialog).open(MethodPreviewDialog, { data: DRAFT });
    const closed = firstValueFrom(ref.afterClosed());
    await TestBed.inject(ApplicationRef).whenStable();
    const pane = document.querySelector("app-method-preview-dialog") as HTMLElement;

    expect(pane.querySelector("app-method-entry")?.textContent).toContain("Dinámica molecular");
    expect(pane.querySelector("app-method-entry")?.textContent).toContain("GROMACS");

    const close = pane.querySelector<HTMLButtonElement>("header button");
    expect(close?.textContent?.trim()).toBe("Cerrar");
    close?.click();

    expect(await closed).toBe(false);
  });
});
