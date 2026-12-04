import { computed, linkedSignal, type Signal, type WritableSignal } from "@angular/core";

export interface HasUnsavedChanges {
  isDirty(): boolean;
}

export interface Draft<T> {
  /** The value a form edits. It follows `load` until the user edits it. */
  readonly value: WritableSignal<T>;
  /** Whether the value differs from the last loaded or saved one. */
  readonly changed: Signal<boolean>;
  /** Records the current value as saved. */
  commit(): void;
}

/**
 * A form value that knows whether it holds unsaved changes. It compares values rather than reading the form's
 * dirty flag, because Angular marks a date input dirty when it first renders, and an edit the user reverts is not a change.
 */
export function draft<T>(load: () => T): Draft<T> {
  const saved = linkedSignal(load);
  const value = linkedSignal(() => saved());
  return {
    value,
    changed: computed(() => JSON.stringify(value()) !== JSON.stringify(saved())),
    commit: () => saved.set(value()),
  };
}
