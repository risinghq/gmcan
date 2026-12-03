import type { AbstractControl } from "@angular/forms";

/** The message for the first error on a form field, or null when it is valid. */
export function fieldProblem(control: AbstractControl): string | null {
  if (control.hasError("required")) return $localize`Completa este campo.`;
  if (control.hasError("email")) return $localize`Escribe un correo válido, como nombre@dominio.com.`;
  if (control.hasError("minlength")) return $localize`Usa al menos 8 caracteres.`;
  return null;
}
