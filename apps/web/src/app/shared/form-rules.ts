import {
  type FieldTree,
  email,
  minLength,
  required,
  requiredError,
  type SchemaPath,
  validate,
} from "@angular/forms/signals";
import { PASSWORD_MIN_LENGTH } from "@gmcan/contracts/formats";

const MISSING = $localize`Completa este campo.`;

/** The API trims text before it checks it, so blank text is missing too. */
export function filled(path: SchemaPath<string>): void {
  validate(path, ({ value }) => (value().trim() ? undefined : requiredError({ message: MISSING })));
}

export function filledEmail(path: SchemaPath<string>): void {
  filled(path);
  email(path, { message: $localize`Escribe un correo válido, como nombre@dominio.com.` });
}

export function password(path: SchemaPath<string>): void {
  required(path, { message: MISSING });
}

export function newPassword(path: SchemaPath<string>): void {
  password(path);
  minLength(path, PASSWORD_MIN_LENGTH, { message: $localize`Usa al menos 8 caracteres.` });
}

/** A field's first problem, once its control has been left or its form submitted. */
export function fieldProblem(field: FieldTree<unknown>): string | null {
  const state = field();
  return state.touched() ? (state.errors()[0]?.message ?? null) : null;
}

export function focusFirstProblem(form: FieldTree<unknown>): void {
  form().errorSummary()[0]?.fieldTree().focusBoundControl();
}
