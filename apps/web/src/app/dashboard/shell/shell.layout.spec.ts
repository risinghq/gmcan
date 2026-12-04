import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import type { Derive } from "@app/shared/routing/derived-data";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { beforeEach, describe, expect, it } from "vitest";

import DashboardShellLayout from "./shell.layout";

@Component({ template: "" })
class StubPage {}

const memberTitle: Derive<string> = (data) => `Miembros - ${data["name"]}`;

const heading = () => document.body.querySelector(".page-title")?.textContent?.trim();

describe("DashboardShellLayout", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          {
            path: "",
            component: DashboardShellLayout,
            children: [
              { path: "news", component: StubPage, title: "Noticias" },
              { path: "member", component: StubPage, data: { name: "Ana Torres", pageTitle: memberTitle } },
              { path: "untitled", component: StubPage },
            ],
          },
        ]),
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it("heads each page with the title of the route it shows, following every navigation", async () => {
    await harness.navigateByUrl("/news");
    expect(heading()).toBe("Noticias");

    await harness.navigateByUrl("/member");
    expect(heading()).toBe("Miembros - Ana Torres");

    await harness.navigateByUrl("/untitled");
    expect(heading()).toBe("Dashboard");
  });
});
