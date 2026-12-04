import { applyEach, required, type SchemaPath, validate } from "@angular/forms/signals";
import { filled } from "@app/shared/form-rules";

/** A contract schema, such as `LinkSchema`, that a filled optional field must satisfy. */
interface TextFormat {
  safeParse(input: unknown): { success: boolean };
}

/** A blank value is sent as null, so only a filled value is checked against `format`. */
export function blankOr(path: SchemaPath<string>, format: TextFormat): void {
  validate(path, ({ value }) => {
    const text = value().trim();
    return !text || format.safeParse(text).success ? undefined : { kind: "format" };
  });
}

export function filledEach(path: SchemaPath<string[]>): void {
  applyEach(path, filled);
}

/** `required` counts an empty list as filled, so the length check is separate; `required` still marks the field. */
export function filledList(path: SchemaPath<readonly unknown[]>): void {
  required(path);
  validate(path, ({ value }) => (value().length ? undefined : { kind: "required" }));
}

export function blankToNull(text: string): string | null {
  return text.trim() || null;
}
