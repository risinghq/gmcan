import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";

/** The search box of the desktop header. It is a plain GET form, so it also works before the page's script runs. */
@Component({
  selector: "app-header-search",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <form role="search" method="get" action="search" (submit)="submit($event, field)">
      <app-icon name="search" />
      <input
        #field
        type="search"
        name="q"
        required
        autocomplete="off"
        spellcheck="false"
        enterkeyhint="search"
        i18n-aria-label
        aria-label="Buscar en el sitio"
        i18n-placeholder
        placeholder="Buscar…"
      />
    </form>
  `,
  styles: `
    form {
      position: relative;
    }

    app-icon {
      position: absolute;
      top: 50%;
      left: 12px;
      font-size: 18px;
      color: var(--text-3);
      pointer-events: none;
      transform: translateY(-50%);
    }

    input {
      width: 100%;
      height: 44px;
      padding: 0 10px 0 38px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      font-size: 16px;
      color: var(--ink);
      background: #ffffff;

      &:focus-visible {
        outline: 2px solid var(--green);
        outline-offset: 1px;
      }
    }

    input::placeholder {
      color: var(--text-3);
    }
  `,
})
export class HeaderSearchComponent {
  private readonly router = inject(Router);

  protected submit(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    const q = field.value.trim();
    if (!q) return;
    field.value = "";
    void this.router.navigate(["/search"], { queryParams: { q } });
  }
}
