import type { AbstractControl } from "@angular/forms";

export type FieldProblem = "missing" | "invalidEmail" | "short";

export function fieldProblem(control: AbstractControl): FieldProblem | null {
  if (control.hasError("required")) return "missing";
  if (control.hasError("email")) return "invalidEmail";
  if (control.hasError("minlength")) return "short";
  return null;
}
