import { TestBed } from "@angular/core/testing";
import { provideRouter, withComponentInputBinding } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { LookupService } from "@app/shared/services/lookup.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import type { AdminProjectListItem } from "@gmcan/contracts/admin";
import type { ProjectStatusCode } from "@gmcan/contracts/public";
import { AdminProjectsApi } from "@gmcan/contracts/routes";
import { beforeEach, describe, expect, it } from "vitest";

import FundingSourcesPage from "./funding/funding-sources.page";
import ProjectListPage from "./list/project-list.page";

function project(id: number, statusCode: ProjectStatusCode): AdminProjectListItem {
  return {
    id,
    code: `P-${id}`,
    title: `Proyecto ${id}`,
    description: "",
    fundedAmountMinor: 0,
    statusCode,
    startDate: "2025-03-01",
    endDate: null,
    researchLineId: 1,
    currencyCode: "pen",
    fundingSourceCode: "vrip",
    members: [],
  };
}

const projects = [project(1, "active"), project(2, "planned"), project(3, "completed")];
const fundingSources = [
  { code: "vrip", name: "VRIP" },
  { code: "none", name: "Sin financiamiento" },
];

describe("project tabs", () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: "dashboard/projects", component: ProjectListPage },
            { path: "dashboard/projects/funding", component: FundingSourcesPage },
          ],
          withComponentInputBinding(),
        ),
        provideFakeApi(answer(AdminProjectsApi.endpoints.list, () => projects)),
        { provide: LookupService, useValue: { fundingSources: () => fundingSources } },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  const texts = (selector: string) =>
    [...(harness.routeNativeElement as HTMLElement).querySelectorAll(selector)].map((element) =>
      element.textContent?.trim(),
    );

  it("counts the projects in each status and the funding sources", async () => {
    await harness.navigateByUrl("/dashboard/projects?status=finished");

    expect(texts("app-tab-links a")).toEqual(["En ejecución (2)", "Concluidos (1)", "Fuentes de financiamiento (2)"]);
    expect(texts("app-tab-links a[aria-current]")).toEqual(["Concluidos (1)"]);
  });

  it("keeps the same counted tabs on the funding sources page", async () => {
    await harness.navigateByUrl("/dashboard/projects/funding");

    expect(texts("app-tab-links a")).toEqual(["En ejecución (2)", "Concluidos (1)", "Fuentes de financiamiento (2)"]);
    expect(texts("app-tab-links a[aria-current]")).toEqual(["Fuentes de financiamiento (2)"]);
    expect(texts("td")).toEqual(["VRIP", "Sin financiamiento"]);
  });
});
