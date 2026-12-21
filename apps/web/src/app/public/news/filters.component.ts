import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import { Router } from "@angular/router";
import { SearchFieldComponent } from "@app/public/components/search-field.component";

@Component({
  selector: "app-news-filters",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SearchFieldComponent],
  template: `
    <app-search-field
      i18n-label
      label="Buscar por título, texto o autor"
      [q]="q()"
      (search)="filter({ q: $event || null })"
    />
    <label>
      <span i18n>Año</span>
      <select #field (change)="filter({ year: field.value || null })">
        <option value="" [selected]="year() === null" i18n="all years|">Todos</option>
        @for (option of years(); track option) {
          <option [value]="option" [selected]="option === year()">{{ option }}</option>
        }
      </select>
    </label>
  `,
  styles: `
    :host {
      display: grid;
      gap: 16px;

      @media (min-width: 721px) {
        grid-template-columns: minmax(0, 1fr) 160px;
      }
    }

    label {
      display: grid;
      gap: 6px;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
    }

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
      font-variant-numeric: tabular-nums;
      color: var(--ink);
    }

    select:focus-visible {
      border-color: var(--green);
      outline: 2px solid var(--green);
      outline-offset: 0;
    }
  `,
})
export class NewsFiltersComponent {
  private readonly router = inject(Router);

  readonly q = input.required<string>();
  readonly year = input.required<string | null>();
  readonly years = input.required<readonly string[]>();

  protected filter(change: Record<string, string | null>): void {
    void this.router.navigate([], {
      queryParams: { ...change, page: null },
      queryParamsHandling: "merge",
      replaceUrl: true,
    });
  }
}
