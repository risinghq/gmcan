import { Dialog } from "@angular/cdk/dialog";
import { ApplicationRef } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { openPreview } from "@app/dashboard/components/preview/preview-frame.component";
import type { ArticleContent } from "@app/public/news-article/article.component";
import { describe, expect, it } from "vitest";

import { NewsPreviewDialog } from "./news-preview.dialog";

const PREVIEW: ArticleContent = {
  title: "Integración de Dinámica Molecular",
  summary: "Una charla abierta.",
  body: "<p>Cuerpo</p>",
  asset: null,
  publishedAt: "2024-06-11",
  newsKindName: "Eventos",
  authorName: "Justo Rojas",
  authorSlug: "",
  authorPhotoUrl: null,
};

const squash = (node: Element | null) => node?.textContent?.replace(/\s+/g, " ").trim();

describe("NewsPreviewDialog", () => {
  it("shows the draft as the public article, without share links", async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    openPreview(TestBed.inject(Dialog), NewsPreviewDialog, PREVIEW);
    await TestBed.inject(ApplicationRef).whenStable();
    const pane = document.querySelector("[role=dialog]") as HTMLElement;

    expect(pane.querySelector("h1")?.textContent).toBe("Integración de Dinámica Molecular");
    expect(squash(pane.querySelector(".meta"))).toBe("Eventos · 11 de junio de 2024");
    expect(squash(pane.querySelector(".author p"))).toBe("Por Justo Rojas");
    expect(pane.querySelector("app-news-share")).toBeNull();
  });
});
