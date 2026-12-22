import { APP_BASE_HREF, DOCUMENT } from "@angular/common";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { describe, expect, it, vi } from "vitest";

import { environment } from "../../environments/environment";
import { openSitePageGuard } from "./open-site-page.guard";

describe("openSitePageGuard", () => {
  it("loads the page in the visitor's language with its filters", async () => {
    const assign = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: "publications", canActivate: [openSitePageGuard], children: [] }]),
        { provide: APP_BASE_HREF, useValue: "/en/" },
        { provide: DOCUMENT, useValue: Object.create(document, { location: { value: { assign } } }) },
      ],
    });

    await TestBed.inject(Router).navigateByUrl("/publications?type=thesis");

    expect(assign).toHaveBeenCalledExactlyOnceWith(`${environment.siteUrl}/en/publications?type=thesis`);
  });
});
