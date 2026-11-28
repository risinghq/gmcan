import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "app-page-header",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>{{ heading() }}</h1>
    @if (lead()) {
      <p>{{ lead() }}</p>
    }
  `,
  styles: `
    :host {
      display: block;
      padding-bottom: 40px;
      border-bottom: 1px solid var(--rule);
    }

    h1 {
      margin: 0;
      font-size: clamp(30px, 3.6vw, 44px);
      font-weight: 600;
      line-height: 1.15;
      color: var(--ink);
      text-wrap: balance;
    }

    p {
      max-width: 64ch;
      margin: 16px 0 0;
      font-size: 18px;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
    }
  `,
})
export class PageHeaderComponent {
  readonly heading = input.required<string>();
  readonly lead = input<string>();
}
