import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { IconComponent } from "@app/shared/components/icon/icon.component";

/** A labelled search field that filters the list below it on every keystroke. */
@Component({
  selector: "app-search-field",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <label>
      <span>{{ label() }}</span>
      <span class="box">
        <app-icon name="search" />
        <input
          #field
          type="search"
          autocomplete="off"
          spellcheck="false"
          [placeholder]="placeholder()"
          [value]="q()"
          (input)="search.emit(field.value)"
        />
      </span>
    </label>
  `,
  styles: `
    :host {
      display: block;
    }

    label {
      display: grid;
      gap: 6px;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
    }

    .box {
      position: relative;
      display: block;
    }

    app-icon {
      position: absolute;
      top: 50%;
      left: 14px;
      width: 18px;
      height: 18px;
      color: var(--text-3);
      transform: translateY(-50%);
      pointer-events: none;
    }

    input {
      width: 100%;
      min-height: 48px;
      padding: 0 14px 0 42px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      background: #ffffff;
      font: inherit;
      font-size: 16px;
      font-weight: 400;
      color: var(--ink);
    }

    input:focus-visible {
      border-color: var(--green);
      outline: 2px solid var(--green);
      outline-offset: 0;
    }
  `,
})
export class SearchFieldComponent {
  readonly label = input.required<string>();
  readonly placeholder = input("");
  readonly q = input("");

  readonly search = output<string>();
}
