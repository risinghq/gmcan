import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { IconComponent } from "@app/shared/components/icon/icon.component";

/** The search field above a dashboard list, followed by the list's own filters and actions. */
@Component({
  selector: "app-list-toolbar",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <label class="search">
      <input
        #field
        type="search"
        [attr.aria-label]="label()"
        [placeholder]="label()"
        (input)="search.emit(field.value)"
      />
      <app-icon name="search" />
    </label>
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 16px;
    }

    .search {
      display: flex;
      flex: 1 1 12rem;
      min-height: 44px;
      align-items: center;
      margin: 0;
      padding: 3px 24px 3px 16px;
      border: solid 1px #e8e8e8;
      border-radius: 4px;
      background-color: #f5f5f5;
      cursor: text;
    }

    input {
      flex-grow: 1;
      width: 0;
      border: 0;
      background-color: inherit;
      font-size: 16px;
      line-height: 1;
      letter-spacing: 0.3px;
      color: var(--text-3);
    }

    app-icon {
      color: var(--green-dark);
    }
  `,
})
export class ListToolbarComponent {
  readonly label = input.required<string>();
  readonly search = output<string>();
}
