import { Dialog } from "@angular/cdk/dialog";
import { provideHttpClient } from "@angular/common/http";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { openPreview } from "@app/dashboard/components/preview/preview-frame.component";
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
    const ref = openPreview(TestBed.inject(Dialog), MethodPreviewDialog, DRAFT);
    const closed = firstValueFrom(ref.closed);
    await TestBed.inject(ApplicationRef).whenStable();
    const entry = document.querySelector("[role=dialog] app-method-entry") as HTMLElement;

    expect(entry.textContent).toContain("Dinámica molecular");
    expect(entry.textContent).toContain("GROMACS");

    document.querySelector<HTMLButtonElement>("[role=dialog] header button")?.click();

    await closed;
    expect(document.querySelector("[role=dialog]")).toBeNull();
  });
});
