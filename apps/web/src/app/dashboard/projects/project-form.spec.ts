import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { form } from "@angular/forms/signals";
import type { AdminProject } from "@gmcan/contracts/admin";
import { describe, expect, it } from "vitest";

import { NO_FUNDING, projectFields, projectRules, toProjectWrite } from "./project-form";

const project: AdminProject = {
  id: 5,
  createdAt: "2026-01-01",
  updatedAt: "2026-01-01",
  code: "PCONFIGI-2024",
  fundedAmountMinor: 6_200_050,
  statusCode: "completed",
  startDate: "2024-03-01",
  endDate: "2025-02-28",
  researchLineId: 2,
  currencyCode: "pen",
  fundingSourceId: null,
  memberIds: [7, 9],
  translations: {
    es: { title: "Imanes", description: "Descripción" },
    en: { title: "Magnets", description: "Description" },
  },
};

function projectForm(item: AdminProject | null, concluded: boolean) {
  return TestBed.runInInjectionContext(() =>
    form(
      signal(projectFields(item)),
      projectRules(() => concluded),
    ),
  );
}

describe("project form", () => {
  it("writes back the project it loaded", () => {
    const fields = projectForm(project, true);

    const { id: _id, createdAt: _created, updatedAt: _updated, ...write } = project;
    expect(fields().valid()).toBe(true);
    expect(toProjectWrite(fields().value(), "completed")).toEqual(write);
  });

  it("writes the chosen funding source, or none", () => {
    const fields = projectForm({ ...project, fundingSourceId: 3 }, true);
    expect(toProjectWrite(fields().value(), "completed").fundingSourceId).toBe(3);

    fields.fundingSourceId().value.set(NO_FUNDING);
    expect(toProjectWrite(fields().value(), "completed").fundingSourceId).toBeNull();
  });

  it("drops the end date of an ongoing project", () => {
    const fields = projectForm(project, false);

    expect(toProjectWrite(fields().value(), "active").endDate).toBeNull();
  });

  it("asks a concluded project for its end date and lets an ongoing one go without", () => {
    const concluded = projectForm({ ...project, endDate: null }, true);
    const ongoing = projectForm({ ...project, endDate: null }, false);

    expect(concluded.endDate().valid()).toBe(false);
    expect(ongoing.endDate().valid()).toBe(true);
  });

  it("refuses an amount finer than cents and a project with no members", () => {
    const fields = projectForm(project, true);

    fields.fundedAmount().value.set(10.005);
    fields.memberIds().value.set([]);

    expect(fields.fundedAmount().valid()).toBe(false);
    expect(fields.memberIds().valid()).toBe(false);
  });
});
