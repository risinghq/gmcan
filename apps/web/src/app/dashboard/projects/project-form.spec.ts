import type { AdminProject } from "@gmcan/contracts/admin";
import { describe, expect, it } from "vitest";

import { projectForm, projectValue, toProjectWrite } from "./project-form";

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
  fundingSourceCode: "vrip",
  memberIds: [7, 9],
  translations: {
    es: { title: "Imanes", description: "Descripción" },
    en: { title: "Magnets", description: "Description" },
  },
};

describe("project form", () => {
  it("writes back the project it loaded", () => {
    const form = projectForm();
    form.patchValue(projectValue(project));

    const { id: _id, createdAt: _created, updatedAt: _updated, ...write } = project;
    expect(toProjectWrite(form.getRawValue(), "completed")).toEqual(write);
  });

  it("drops the end date of an ongoing project", () => {
    const form = projectForm();
    form.patchValue(projectValue(project));

    expect(toProjectWrite(form.getRawValue(), "active").endDate).toBeNull();
  });
});
