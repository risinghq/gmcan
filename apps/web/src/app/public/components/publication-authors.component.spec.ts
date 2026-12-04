import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import type { PublicationAuthor } from "@gmcan/contracts/public";
import { describe, expect, it } from "vitest";

import { PublicationAuthorsComponent } from "./publication-authors.component";

const AUTHORS: PublicationAuthor[] = [
  { kind: "registered", authorOrder: 1, memberId: 4, memberSlug: "justo-rojas", name: "Justo Rojas", photoUrl: null },
  { kind: "external", authorOrder: 2, name: "Ana Torres" },
  { kind: "registered", authorOrder: 3, memberId: 9, memberSlug: "rosa-cuba", name: "Rosa Cuba", photoUrl: null },
];

async function render(highlight?: number): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(PublicationAuthorsComponent);
  fixture.componentRef.setInput("authors", AUTHORS);
  fixture.componentRef.setInput("highlight", highlight);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe("PublicationAuthorsComponent", () => {
  it("lists every author in order", async () => {
    const names = [...(await render()).querySelectorAll("li")].map((item) => item.textContent?.trim());

    expect(names).toEqual(["Justo Rojas", "Ana Torres", "Rosa Cuba"]);
  });

  it("links members to their profiles and leaves external authors as text", async () => {
    const links = [...(await render()).querySelectorAll("li a")].map((link) => link.getAttribute("href"));

    expect(links).toEqual(["/members/justo-rojas", "/members/rosa-cuba"]);
  });

  it("shows a face for each group member, hidden from assistive tech and the tab order", async () => {
    const faces = (await render()).querySelector(".faces");
    const links = [...(faces?.querySelectorAll("a") ?? [])];

    expect(faces?.getAttribute("aria-hidden")).toBe("true");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/members/justo-rojas", "/members/rosa-cuba"]);
    expect(links.map((link) => link.textContent?.trim())).toEqual(["JR", "RC"]);
    expect(links.every((link) => link.tabIndex === -1)).toBe(true);
  });

  it("marks the highlighted member in bold instead of linking back to them", async () => {
    const element = await render(9);

    expect(element.querySelector("b")?.textContent).toBe("Rosa Cuba");
    expect([...element.querySelectorAll("a")].map((link) => link.textContent)).toEqual(["Justo Rojas"]);
  });
});
