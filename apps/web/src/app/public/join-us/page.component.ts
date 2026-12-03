import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { ApiClient } from "@app/shared/services/api-client";
import type { ContactRequest } from "@gmcan/contracts/public";
import { EmailApi } from "@gmcan/contracts/routes";

import { ApplicationFormComponent } from "./application-form.component";

@Component({
  selector: "app-join-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ApplicationFormComponent, BreadcrumbComponent, RouterLink],
  template: `
    <app-breadcrumb [trail]="trail" />
    <div class="content">
      <h1 i18n>Investiga con nosotros</h1>
      <div role="status">
        @if (sent()) {
          <h2 i18n>Solicitud enviada</h2>
          <p i18n>Gracias. Te responderemos por correo en un plazo de dos semanas.</p>
          <a class="action-link" routerLink="/" i18n>Volver al inicio</a>
        }
      </div>
      @if (!sent()) {
        <p class="lead" i18n>
          Cuéntanos quién eres y qué te interesa. Respondemos por correo en un plazo de dos semanas.
        </p>
        <app-application-form [sending]="sending()" [failed]="failed()" (apply)="send($event)" />
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      padding: 24px var(--page-gutter) 64px;
      background: #ffffff;

      @media (min-width: 961px) {
        padding-bottom: 96px;
      }
    }

    .content {
      max-width: 820px;
    }

    h1 {
      margin: 24px 0 0;
      font-size: clamp(30px, 3.6vw, 44px);
      font-weight: 600;
      line-height: 1.15;
      color: var(--ink);
    }

    h2 {
      margin: 32px 0 0;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.3;
      color: var(--ink);
    }

    p {
      max-width: 64ch;
      margin: 16px 0 0;
      font-size: 18px;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
    }

    .lead {
      font-weight: 300;
    }

    .action-link {
      display: inline-block;
      margin-top: 24px;
      font-size: 16px;
    }

    app-application-form {
      display: block;
      margin-top: 40px;
    }
  `,
})
export default class JoinPageComponent {
  private readonly api = inject(ApiClient);

  protected readonly trail = [{ label: $localize`Investiga con nosotros` }];
  protected readonly sending = signal(false);
  protected readonly failed = signal(false);
  protected readonly sent = signal(false);

  protected send(application: ContactRequest): void {
    this.sending.set(true);
    this.failed.set(false);
    this.api.call(EmailApi.endpoints.contact, { body: application }).subscribe({
      next: () => {
        this.sending.set(false);
        this.sent.set(true);
      },
      error: () => {
        this.sending.set(false);
        this.failed.set(true);
      },
    });
  }
}
