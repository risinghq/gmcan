import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";

@Component({
  selector: "app-search-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form role="search" method="get" (submit)="submit($event, field.value)">
      <label for="search-query" i18n>Buscar en publicaciones, proyectos, miembros y noticias</label>
      <input #field id="search-query" type="search" name="q" [value]="query()" enterkeyhint="search" />
      <button type="submit" i18n>Buscar</button>
    </form>
  `,
  styles: `
    form {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }

    label {
      flex-basis: 100%;
      font-size: 14px;
      font-weight: 600;
      color: var(--ink);
    }

    input {
      flex: 1 1 240px;
      min-width: 0;
      height: 48px;
      padding: 0 14px;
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

    button {
      height: 48px;
      padding: 0 24px;
      border: 0;
      border-radius: var(--radius);
      font-size: 15px;
      font-weight: 600;
      color: #ffffff;
      background: var(--green);
      cursor: pointer;
      transition: background-color 150ms ease-out;

      &:hover {
        background: var(--green-dark);
      }
    }
  `,
})
export class SearchFormComponent {
  readonly query = input("");
  readonly search = output<string>();

  protected submit(event: Event, value: string): void {
    event.preventDefault();
    this.search.emit(value.trim());
  }
}
