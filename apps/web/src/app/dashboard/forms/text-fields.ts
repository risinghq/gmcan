import { FormArray, FormControl, type ValidatorFn, Validators } from "@angular/forms";

/** A contract schema, such as `DoiSchema`, that a filled optional field must satisfy. */
interface TextFormat {
  safeParse(input: unknown): { success: boolean };
}

/** Whitespace alone does not count, matching the API's trimmed `min(1)`. */
export function requiredText(value = ""): FormControl<string> {
  return new FormControl(value, { nonNullable: true, validators: [Validators.required, Validators.pattern(/\S/)] });
}

/** A blank value is sent as null, so only a filled value is checked against `format`. */
export function optionalText(format?: TextFormat): FormControl<string> {
  const validators: ValidatorFn[] = format
    ? [(control) => (!control.value.trim() || format.safeParse(control.value.trim()).success ? null : { format: true })]
    : [];
  return new FormControl("", { nonNullable: true, validators });
}

export function textList(values: readonly string[], validators: ValidatorFn[] = []): FormArray<FormControl<string>> {
  return new FormArray(values.map(requiredText), validators);
}
