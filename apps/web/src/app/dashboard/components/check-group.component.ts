import { ChangeDetectionStrategy, Component, computed, input, model, output } from "@angular/core";
import type { FormValueControl } from "@angular/forms/signals";
import type { NamedOption } from "@app/dashboard/forms/named-option";

@Component({
  selector: "app-check-group",
  changeDetection: ChangeDetectionStrategy.OnPush,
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
              (blur)="touch.emit()"
            />
            {{ option.name }}
          </label>
        }
      </div>
    </fieldset>
  `,
})
export class CheckGroupComponent implements FormValueControl<number[]> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly NamedOption[]>();

  readonly value = model<number[]>([]);
  readonly required = input(false);
  readonly disabled = input(false);
  readonly touch = output();

  protected readonly selected = computed(() => new Set(this.value()));

  protected toggle(id: number, checked: boolean): void {
    const rest = this.value().filter((value) => value !== id);
    this.value.set(checked ? [...rest, id] : rest);
  }
}
