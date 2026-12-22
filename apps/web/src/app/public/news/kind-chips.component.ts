import { ChangeDetectionStrategy, Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { LookupService } from "@app/shared/services/lookup.service";
import { NEWS_KIND_CODES } from "@gmcan/contracts/codes";
import type { NewsKindCode } from "@gmcan/contracts/public";

interface Chip {
  label: string;
  count: number;
  kind: NewsKindCode | null;
}

@Component({
  selector: "app-news-kind-chips",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <nav i18n-aria-label aria-label="Categoría">
      @for (chip of chips(); track chip.kind) {
        <a
          [routerLink]="[]"
          [queryParams]="{ kind: chip.kind, page: null }"
          queryParamsHandling="merge"
          [attr.aria-current]="chip.kind === active() ? 'true' : null"
          >{{ chip.label }} <span>{{ chip.count }}</span></a
        >
      }
    </nav>
  `,
  styles: `
    nav {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    a {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 44px;
      padding: 0 14px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      font-size: 14px;
      color: var(--ink);
      text-decoration: none;

      &:hover {
        border-color: var(--green);
      }
    }

    span {
      font-variant-numeric: tabular-nums;
      color: var(--text-3);
    }

    a[aria-current] {
      border-color: var(--green);
      background: var(--green-light);
      color: var(--green-dark);
      box-shadow: inset 0 0 0 1px var(--green);

      span {
        color: inherit;
      }
    }
  `,
})
export class NewsKindChipsComponent {
  private readonly lookup = inject(LookupService);

  readonly active = input.required<NewsKindCode | null>();
  readonly counts = input.required<Record<NewsKindCode, number>>();

  protected readonly chips = computed((): Chip[] => {
    const counts = this.counts();
    const names = new Map(this.lookup.newsKinds().map((kind) => [kind.code, kind.name]));
    const kinds = NEWS_KIND_CODES.filter((kind) => counts[kind] > 0 || kind === this.active()).map((kind) => ({
      label: names.get(kind) ?? kind,
      count: counts[kind],
      kind,
    }));
    const total = kinds.reduce((sum, chip) => sum + chip.count, 0);
    return [{ label: $localize`:all news kinds:Todas`, count: total, kind: null }, ...kinds];
  });
}
