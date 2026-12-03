import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { Title } from "@angular/platform-browser";
import { provideRouter, type Routes, TitleStrategy } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { routes } from "@app/app.routes";
import { AppTitleStrategy } from "@app/shared/routing/app-title.strategy";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { describe, expect, it } from "vitest";

import NotFoundPage from "./not-found.page";

async function open(url: string, config: Routes): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: [
      provideRuntimeConfig(),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter(config),
      { provide: TitleStrategy, useClass: AppTitleStrategy },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return harness.routeNativeElement as HTMLElement;
}

describe("NotFoundPage", () => {
  // The real routes lazy-load the whole public shell; a cold import under a
  // parallel run can take longer than the default budget.
  it("names the missing page in the tab title and links home inside the site layout", async () => {
    const page = await open("/no-such-page", routes);

    expect(TestBed.inject(Title).getTitle()).toBe("GMCAN | Página no encontrada");
    expect(page.querySelector("app-site-header")).not.toBeNull();
    expect(page.querySelector("app-not-found .not-btn")?.getAttribute("href")).toBe("/");
  }, 30_000);

  it("sends a dashboard user back to the dashboard", async () => {
    const page = await open("/dashboard/no-such-page", [{ path: "**", component: NotFoundPage }]);

    expect(page.querySelector("a")?.getAttribute("href")).toBe("/dashboard");
    expect(page.querySelector("a")?.textContent?.trim()).toBe("Volver al dashboard");
  });
});
