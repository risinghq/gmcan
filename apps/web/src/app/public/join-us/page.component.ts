import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BreadcrumbComponent } from "@app/public/components/breadcrumb.component";
import { EmailService } from "@app/shared/services/email.service";
import { SessionService } from "@app/shared/services/session.service";
import type { ContactRequest } from "@gmcan/contracts/public";

import { ApplicationFormComponent } from "./application-form.component";

@Component({
  selector: "app-join-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ApplicationFormComponent, BreadcrumbComponent, RouterLink],
  template: `
    @let text = language().joinText;
    <app-breadcrumb [trail]="[{ label: language().join }]" />
    <div class="content">
      <h1>{{ language().join }}</h1>
      <div role="status">
        @if (sent()) {
          <h2>{{ text.sent }}</h2>
          <p>{{ text.sentText }}</p>
          <a class="action-link" routerLink="/">{{ text.home }}</a>
        }
      </div>
      @if (!sent()) {
        <p class="lead">{{ text.lead }}</p>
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
  private readonly email = inject(EmailService);

  protected readonly language = inject(SessionService).language;
  protected readonly sending = signal(false);
  protected readonly failed = signal(false);
  protected readonly sent = signal(false);

  protected send(application: ContactRequest): void {
    this.sending.set(true);
    this.failed.set(false);
    this.email.sendApplication(application).subscribe({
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
