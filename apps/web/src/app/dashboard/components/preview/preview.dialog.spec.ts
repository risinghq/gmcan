import { Dialog } from "@angular/cdk/dialog";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { PreviewDraft } from "@gmcan/contracts/public";
import { afterEach, describe, expect, it, vi } from "vitest";

import { openPreview } from "./preview.dialog";

const draft: PreviewDraft = {
  kind: "news",
  content: {
    title: "Grafeno",
    summary: "",
    body: "",
    asset: null,
    publishedAt: "2026-12-01",
    newsKindName: "Evento",
    authorName: "",
    authorSlug: "",
    authorPhotoUrl: null,
  },
};

const panel = () => document.querySelector<HTMLElement>("[role=dialog]");

async function open(): Promise<void> {
  openPreview(TestBed.inject(Dialog), "en", draft);
  await TestBed.inject(ApplicationRef).whenStable();
}

describe("openPreview", () => {
  afterEach(() => {
    TestBed.inject(Dialog).closeAll();
    vi.unstubAllGlobals();
  });

  it("frames the page the public site renders for the draft", async () => {
    const send = vi.fn(async (_path: string, _init: RequestInit) => new Response("<h1>Grafeno</h1>"));
    vi.stubGlobal("fetch", send);
    await open();

    const [path, init] = send.mock.calls[0]!;
    expect(path).toBe("/en/preview");
    expect(JSON.parse(String(init.body))).toEqual(draft);
    const frame = panel()?.querySelector("iframe");
    expect(frame?.getAttribute("srcdoc") ?? frame?.srcdoc).toBe("<h1>Grafeno</h1>");
  });

  it("offers to try again when the page cannot be rendered", async () => {
    const send = vi.fn(async () => new Response("", { status: 502 }));
    vi.stubGlobal("fetch", send);
    await open();
    expect(panel()?.querySelector("[role=alert]")?.textContent).toContain("No se pudo cargar la vista previa.");

    send.mockResolvedValueOnce(new Response("<h1>Grafeno</h1>"));
    panel()?.querySelector<HTMLButtonElement>("[role=alert] button")?.click();
    await TestBed.inject(ApplicationRef).whenStable();
    expect(panel()?.querySelector("iframe")).not.toBeNull();
  });
});
