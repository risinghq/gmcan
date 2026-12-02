import { TestBed } from "@angular/core/testing";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import { provideRouter } from "@angular/router";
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

describe("NewsPreviewDialog", () => {
  it("shows the draft as the public article, without share links", async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: MAT_DIALOG_DATA, useValue: PREVIEW }],
    });
    const fixture = TestBed.createComponent(NewsPreviewDialog);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector("h1")?.textContent).toBe("Integración de Dinámica Molecular");
    expect(element.querySelector(".meta")?.textContent?.replace(/\s+/g, " ").trim()).toBe(
      "Eventos · 11 de junio de 2024",
    );
    expect(element.querySelector(".author p")?.textContent?.replace(/\s+/g, " ").trim()).toBe("Por Justo Rojas");
    expect(element.querySelector("app-news-share")).toBeNull();
    expect(element.querySelector("header button")?.textContent).toBe("Cerrar");
  });
});
