import { ChangeDetectionStrategy, Component, computed, inject, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { SessionService } from "@app/shared/services/session.service";

import { OLDER } from "./query";

export interface LineOption {
  id: number;
  name: string;
}

@Component({
  selector: "app-publication-filters",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent, RouterLink],
  template: `
    @let label = text();
    <div class="fields">
      <label>
        <span>{{ label.search }}</span>
        <span class="box">
          <app-icon name="search" />
          <input
            type="search"
            [value]="q()"
            [placeholder]="label.placeholder"
            (input)="search.emit($any($event.target).value)"
          />
        </span>
      </label>
      <label>
        <span>{{ label.line }}</span>
        <select (change)="line.emit($any($event.target).value)">
          <option value="" [selected]="lineId() === null">{{ label.allLines }}</option>
          @for (option of lines(); track option.id) {
            <option [value]="option.id" [selected]="option.id === lineId()">{{ option.name }}</option>
          }
        </select>
      </label>
    </div>
    <div class="years" role="group" [attr.aria-label]="label.year">
      <span>{{ label.year }}</span>
      <a
        [routerLink]="[]"
        [queryParams]="{ year: null, page: null }"
        queryParamsHandling="merge"
        [attr.aria-current]="year() === null ? 'true' : null"
        >{{ label.allYears }}</a
      >
      @for (option of years(); track option) {
        <a
          [routerLink]="[]"
          [queryParams]="{ year: option, page: null }"
          queryParamsHandling="merge"
          [attr.aria-current]="year() === option ? 'true' : null"
          >{{ option === older ? label.olderYears : option }}</a
        >
      }
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 20px;
    }

    .fields {
      display: grid;
      gap: 16px;

      @media (min-width: 721px) {
        grid-template-columns: minmax(0, 1fr) 260px;
      }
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
    }

    input,
    select {
      width: 100%;
      min-height: 48px;
      padding: 0 14px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      background: #ffffff;
      font: inherit;
      font-size: 16px;
      font-weight: 400;
      color: var(--ink);

      &:focus-visible {
        border-color: var(--green);
        outline: 2px solid var(--green);
        outline-offset: 0;
      }
    }

    input {
      padding-left: 42px;
    }

    .years {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;

      > span {
        margin-right: 4px;
        font-size: 14px;
        font-weight: 600;
        color: var(--ink);
      }
    }

    .years a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 16px;
      border: 1px solid var(--field-border);
      border-radius: 999px;
      font-size: 14px;
      font-variant-numeric: tabular-nums;
      color: var(--text-2);
      text-decoration: none;

      &:hover {
        border-color: var(--green);
      }
    }

    .years a[aria-current] {
      border-color: var(--green);
      background: #e3efe3;
      color: var(--green-dark);
    }
  `,
})
export class PublicationFiltersComponent {
  private readonly language = inject(SessionService).language;
  protected readonly text = computed(() => this.language().publicationsText);
  protected readonly older = OLDER;

  readonly q = input.required<string>();
  readonly lineId = input.required<number | null>();
  readonly year = input.required<string | null>();
  readonly lines = input.required<readonly LineOption[]>();
  readonly years = input.required<readonly string[]>();

  readonly search = output<string>();
  readonly line = output<string>();
}
