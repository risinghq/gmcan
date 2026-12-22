import { applyEach, min, required, type SchemaPathTree, validate } from "@angular/forms/signals";
import { filled } from "@app/shared/form-rules";
import { dayValue, today } from "@app/shared/utils/date";
import { fromMinorUnits, toMinorUnits } from "@app/shared/utils/money";
import type { AdminProject, ProjectWrite } from "@gmcan/contracts/admin";
import { translationsBy } from "@gmcan/contracts/locale";
import type { CurrencyCode, ProjectStatusCode } from "@gmcan/contracts/public";

import { filledList } from "../forms/rules";
import { isOngoing } from "./project-status";

/** The funding choice of a project with no source. An empty choice is one not made yet. */
export const NO_FUNDING = "none";

/** Native selects hold text, so the line, the source and the currency are strings until the project is sent. */
export interface ProjectFields {
  code: string;
  researchLineId: string;
  memberIds: number[];
  fundingSourceId: string;
  currencyCode: string;
  fundedAmount: number | null;
  startDate: string;
  endDate: string;
  translations: AdminProject["translations"];
}

export function projectFields(item: AdminProject | null): ProjectFields {
  return {
    code: item?.code ?? "",
    researchLineId: item ? String(item.researchLineId) : "",
    memberIds: item?.memberIds ?? [],
    fundingSourceId: item ? String(item.fundingSourceId ?? NO_FUNDING) : "",
    currencyCode: item?.currencyCode ?? "",
    fundedAmount: item ? fromMinorUnits(item.fundedAmountMinor) : null,
    startDate: item ? dayValue(item.startDate) : "",
    endDate: item ? dayValue(item.endDate) : "",
    translations: item?.translations ?? translationsBy(() => ({ title: "", description: "" })),
  };
}

/** A concluded project needs an end date; an ongoing one has none. */
export function projectRules(concluded: () => boolean) {
  return (project: SchemaPathTree<ProjectFields>): void => {
    filled(project.code);
    filled(project.researchLineId);
    filledList(project.memberIds);
    filled(project.fundingSourceId);
    filled(project.currencyCode);
    required(project.fundedAmount);
    min(project.fundedAmount, 0);
    validate(project.fundedAmount, ({ value }) => {
      const amount = value();
      return amount === null || /^\d+(\.\d{1,2})?$/.test(String(amount)) ? undefined : { kind: "cents" };
    });
    filled(project.startDate);
    required(project.endDate, { when: () => concluded() });
    applyEach(project.translations, (fields) => {
      filled(fields.title);
      filled(fields.description);
    });
  };
}

/** `projectRules` guarantees the shared fields. A concluded project without an end date ends today. */
export function toProjectWrite(value: ProjectFields, statusCode: ProjectStatusCode): ProjectWrite {
  return {
    code: value.code,
    researchLineId: Number(value.researchLineId),
    memberIds: value.memberIds,
    fundingSourceId: value.fundingSourceId === NO_FUNDING ? null : Number(value.fundingSourceId),
    currencyCode: value.currencyCode as CurrencyCode,
    fundedAmountMinor: toMinorUnits(value.fundedAmount ?? 0),
    statusCode,
    startDate: value.startDate,
    endDate: isOngoing(statusCode) ? null : value.endDate || today(),
    translations: value.translations,
  };
}
