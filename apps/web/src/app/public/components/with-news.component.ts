import { ChangeDetectionStrategy, Component, input } from "@angular/core";

import { LatestNewsComponent } from "./latest-news.component";

/** Lays a page's content beside the latest news; the news drops below it on narrow screens. */
@Component({
  selector: "app-with-news",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LatestNewsComponent],
  template: `
    <ng-content />
    <app-latest-news [exclude]="exclude()" />
  `,
  styles: `
    :host {
      display: block;

      @media (min-width: 1200px) {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 300px;
        gap: 64px;
        align-items: start;
      }
    }

    app-latest-news {
      margin-top: 64px;

      @media (min-width: 1200px) {
        margin-top: 0;
      }
    }
  `,
})
export class WithNewsComponent {
  /** The slug of the article the page already shows. */
  readonly exclude = input<string>();
}
