import { ChangeDetectionStrategy, Component, inject, input } from "@angular/core";
import type { AboutView } from "@app/public/about/data";
import { PageHeaderComponent } from "@app/shared/components/page-header.component";
import { SessionService } from "@app/shared/services/session.service";

import { ObjectiveListComponent } from "./objective-list.component";
import { ServiceListComponent } from "./service-list.component";

@Component({
  selector: "app-about-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ObjectiveListComponent, PageHeaderComponent, ServiceListComponent],
  template: `
    @let page = about();
    <app-page-header [heading]="language().who" [lead]="page.lead" />
    @if (page.photo) {
      <figure>
        <img [src]="page.photo" [alt]="page.photoCaption" width="750" height="500" fetchpriority="high" />
        <figcaption>{{ page.photoCaption }}</figcaption>
      </figure>
    }
    <div class="body" [innerHTML]="page.description"></div>
    @if (page.objectives.length > 0) {
      <app-objective-list [objectives]="page.objectives" />
    }
    <app-service-list id="servicios" [lead]="page.servicesLead" [services]="page.services" [email]="page.email" />
  `,
  styles: `
    :host {
      display: block;
      max-width: 820px;
    }

    figure {
      margin: 32px 0 0;
    }

    img {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 8 / 3.4;
      object-fit: cover;
      border-radius: var(--radius);
    }

    figcaption {
      margin-top: 10px;
      font-size: 14px;
      color: var(--text-3);
    }

    .body {
      max-width: 68ch;
      margin-top: 32px;
      font-size: 16px;
      line-height: 1.65;
      color: var(--ink);
    }

    .body ::ng-deep p {
      margin: 0 0 16px;
      text-wrap: pretty;
    }

    .body ::ng-deep > :last-child {
      margin-bottom: 0;
    }

    app-objective-list,
    app-service-list {
      margin-top: 56px;
    }
  `,
})
export default class AboutPageComponent {
  protected readonly language = inject(SessionService).language;

  readonly about = input.required<AboutView>();
}
