import { FormControl, FormGroup, Validators } from "@angular/forms";
import { localeForm } from "@app/dashboard/forms/locale-form";
import { parseLocalDate, toIsoDate } from "@app/shared/utils/date";
import { fromMinorUnits, toMinorUnits } from "@app/shared/utils/money";
import type { AdminProject, ProjectWrite } from "@gmcan/contracts/admin";
import type { CurrencyCode, FundingSourceCode, ProjectStatusCode } from "@gmcan/contracts/public";

import { requiredText } from "../forms/text-fields";
import { isOngoing } from "./project-status";

export function projectForm() {
  return new FormGroup({
    code: requiredText(),
    researchLineId: new FormControl<number | null>(null, Validators.required),
    memberIds: new FormControl<number[]>([], { nonNullable: true, validators: Validators.required }),
    fundingSourceCode: new FormControl<FundingSourceCode | null>(null, Validators.required),
    currencyCode: new FormControl<CurrencyCode | null>(null, Validators.required),
    fundedAmount: new FormControl<number | null>(null, [Validators.required, Validators.pattern(/^\d+(\.\d{1,2})?$/)]),
    startDate: new FormControl<Date | null>(null, Validators.required),
    endDate: new FormControl<Date | null>(null),
    translations: localeForm(() => ({ title: requiredText(), description: requiredText() })),
  });
}

type ProjectFormValue = ReturnType<ReturnType<typeof projectForm>["getRawValue"]>;

export function projectValue(item: AdminProject): ProjectFormValue {
  return {
    code: item.code,
    researchLineId: item.researchLineId,
    memberIds: item.memberIds,
    fundingSourceCode: item.fundingSourceCode,
    currencyCode: item.currencyCode,
    fundedAmount: fromMinorUnits(item.fundedAmountMinor),
    startDate: parseLocalDate(item.startDate) ?? null,
    endDate: item.endDate ? (parseLocalDate(item.endDate) ?? null) : null,
    translations: item.translations,
  };
}

/**
 * The required validators guarantee the shared fields. A concluded project without an end date
 * ends today. An ongoing project has none.
 */
export function toProjectWrite(value: ProjectFormValue, statusCode: ProjectStatusCode): ProjectWrite {
  const { code, researchLineId, memberIds, fundingSourceCode, currencyCode, fundedAmount, startDate, endDate } = value;
  if (researchLineId === null || !fundingSourceCode || !currencyCode || fundedAmount === null || !startDate) {
    throw new Error("The project form is incomplete");
  }
  return {
    code,
    researchLineId,
    memberIds,
    fundingSourceCode,
    currencyCode,
    fundedAmountMinor: toMinorUnits(Number(fundedAmount)),
    statusCode,
    startDate: toIsoDate(startDate),
    endDate: isOngoing(statusCode) ? null : toIsoDate(endDate ?? new Date()),
    translations: value.translations,
  };
}
