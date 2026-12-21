import { CdkDropList } from "@angular/cdk/drag-drop";
import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { AuthzService } from "@app/shared/services/authz.service";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import { beforeEach, describe, expect, it } from "vitest";

import PublicationPage from "./publication.page";

const candidates: AuthorCandidate[] = [
  { kind: "registered", memberId: 7, name: "Luis Pérez", photoUrl: null },
  { kind: "registered", memberId: 9, name: "Rosa Quispe", photoUrl: null },
];

const article: AdminPublication = {
  id: 3,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  asset: null,
  doi: null,
  url: null,
  publishedAt: "2024-05-10",
  subtype: { kindCode: "journal_article", journalArticle: { journalId: 4, issue: 12 } },
  authors: [
    { kind: "registered", memberId: 7, authorOrder: 1 },
    { kind: "external", externalName: "Ana Ruiz", authorOrder: 2 },
    { kind: "registered", memberId: 9, authorOrder: 3 },
  ],
  researchLineIds: [],
  translations: {
    es: { title: "Imanes", abstract: "" },
    en: { title: "Magnets", abstract: "" },
  },
};

describe("PublicationPage authors", () => {
  let fixture: ComponentFixture<PublicationPage>;

  const authors = () =>
    [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>(".authors input")].map(
      (input) => input.value,
    );

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRuntimeConfig(), provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(AuthzService).setCapabilities(["publications.write"]);
    fixture = TestBed.createComponent(PublicationPage);
    fixture.componentRef.setInput("kind", "journal_article");
    fixture.componentRef.setInput("list", "/dashboard/publications");
    fixture.componentRef.setInput("item", article);
    fixture.componentRef.setInput("authorCandidates", candidates);
    fixture.detectChanges();
  });

  it("moves an author to where it is dropped", () => {
    const list = fixture.debugElement.query(By.directive(CdkDropList)).injector.get(CdkDropList);
    list.dropped.emit({ previousIndex: 0, currentIndex: 2 } as never);
    fixture.detectChanges();

    expect(authors()).toEqual(["Ana Ruiz", "Rosa Quispe", "Luis Pérez"]);
    expect(fixture.componentInstance.isDirty()).toBe(true);
  });

  it("moves an author up from the keyboard", () => {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[aria-label="Subir autor 3"]')!.click();
    fixture.detectChanges();

    expect(authors()).toEqual(["Luis Pérez", "Rosa Quispe", "Ana Ruiz"]);
  });

  it("locks the form for a member who is not the main author", () => {
    TestBed.inject(AuthzService).setCapabilities([]);
    fixture.detectChanges();

    const page = fixture.nativeElement as HTMLElement;
    expect(page.querySelector<HTMLFieldSetElement>("fieldset.fields")!.disabled).toBe(true);
    expect(page.querySelector(".form-actions")).toBeNull();
    expect(page.querySelectorAll(".authors button, .add-author")).toHaveLength(0);
    expect(page.textContent).toContain("Solo el autor principal puede editar este registro.");
  });
});
