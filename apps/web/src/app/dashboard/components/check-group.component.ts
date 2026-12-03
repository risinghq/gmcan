import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  forwardRef,
  input,
  signal,
} from "@angular/core";
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import type { NamedOption } from "@app/dashboard/forms/named-option";

@Component({
  selector: "app-check-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CheckGroupComponent), multi: true }],
  template: `
    <fieldset class="check-group" [disabled]="disabled()">
      <legend class="field-label" [class.required]="required()">{{ label() }}</legend>
      <div class="check-options">
        @for (option of options(); track option.id) {
          <label class="check-option">
            <input
              type="checkbox"
              [checked]="selected().has(option.id)"
              (change)="toggle(option.id, $any($event.target).checked)"
              (blur)="onTouched()"
            />
            {{ option.name }}
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class CheckGroupComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly options = input.required<readonly NamedOption[]>();
  readonly required = input(false, { transform: booleanAttribute });

  protected readonly value = signal<number[]>([]);
  protected readonly selected = computed(() => new Set(this.value()));
  protected readonly disabled = signal(false);
  private onChange: (value: number[]) => void = () => {};
  protected onTouched: () => void = () => {};

  protected toggle(id: number, checked: boolean): void {
    const rest = this.value().filter((value) => value !== id);
    this.value.set(checked ? [...rest, id] : rest);
    this.onChange(this.value());
  }

  writeValue(value: number[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: number[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }
}
