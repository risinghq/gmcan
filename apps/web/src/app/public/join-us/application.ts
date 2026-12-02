import type { AbstractControl, FormBuilder, ValidationErrors } from "@angular/forms";
import { Validators } from "@angular/forms";
import type { ApplicantProfile, ContactRequest } from "@gmcan/contracts/public";

const filled = (control: AbstractControl<string>): ValidationErrors | null =>
  control.value.trim() ? null : { required: true };

export function applicationForm(builder: FormBuilder) {
  return builder.nonNullable.group({
    profile: builder.nonNullable.control<ApplicantProfile>("student"),
    name: ["", filled],
    email: ["", [filled, Validators.email]],
    phone: [""],
    affiliation: ["", filled],
    researchLine: [""],
    message: ["", filled],
  });
}

export type ApplicationForm = ReturnType<typeof applicationForm>;
export type ApplicationField = keyof ApplicationForm["controls"];

export function toContactRequest(form: ApplicationForm): ContactRequest {
  const value = form.getRawValue();
  return {
    profile: value.profile,
    name: value.name.trim(),
    email: value.email.trim(),
    phone: value.phone.trim() || null,
    affiliation: value.affiliation.trim(),
    researchLine: value.researchLine || null,
    message: value.message.trim(),
  };
}

export function errorKind(errors: ValidationErrors | null): "required" | "invalidEmail" | null {
  if (!errors) return null;
  return errors["required"] ? "required" : "invalidEmail";
}
