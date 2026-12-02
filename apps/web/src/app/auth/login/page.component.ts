import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "@app/shared/services/auth.service";
import { EmailService } from "@app/shared/services/email.service";
import { GroupService } from "@app/shared/services/group.service";
import { SessionService } from "@app/shared/services/session.service";
import { finalize, map } from "rxjs";

import { AuthFrameComponent } from "../auth-frame.component";
import { ResetFormComponent } from "./reset-form.component";
import { Credentials, SignInFormComponent } from "./sign-in-form.component";

type View = "signIn" | "reset" | "sent";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthFrameComponent, ResetFormComponent, SignInFormComponent],
  template: `
    @let text = language().accessText;
    <app-auth-frame back="/" [backLabel]="text.back" [heading]="heading()" [lead]="lead()">
      @switch (view()) {
        @case ("signIn") {
          <app-sign-in-form
            [pending]="pending()"
            [rejected]="failed()"
            (signIn)="signIn($event)"
            (forgot)="switchTo('reset', $event)"
          />
        }
        @case ("reset") {
          <app-reset-form
            [address]="email()"
            [pending]="pending()"
            [failed]="failed()"
            (requestLink)="requestLink($event)"
            (back)="switchTo('signIn', $event)"
          />
        }
        @case ("sent") {
          <p class="notice" role="status">
            {{ text.sentBefore }} <strong>{{ email() }}</strong> {{ text.sentAfter }}
          </p>
          <p class="spam">
            {{ text.spam }}
            <a class="text-link" [href]="'mailto:' + groupEmail()">{{ groupEmail() }}</a>.
          </p>
          <button class="button button-outline" type="button" (click)="switchTo('signIn', email())">
            {{ text.backToSignIn }}
          </button>
        }
      }
    </app-auth-frame>
  `,
  styles: `
    .notice {
      margin: 28px 0 0;
      padding: 16px;
      border: 1px solid #b9d6ba;
      border-radius: var(--radius);
      background: #eef4ee;
      font-size: 15px;
      line-height: 1.5;
      color: var(--ink);
      overflow-wrap: anywhere;
    }

    .spam {
      margin: 16px 0 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--text-3);
    }

    .button-outline {
      width: 100%;
      min-height: 48px;
      margin-top: 24px;
      font-size: 16px;
    }
  `,
})
export default class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly emails = inject(EmailService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

  protected readonly language = inject(SessionService).language;
  protected readonly groupEmail = toSignal(
    inject(GroupService)
      .getGroup()
      .pipe(map((group) => group.email)),
    {
      initialValue: "",
    },
  );

  protected readonly view = signal<View>(
    inject(ActivatedRoute).snapshot.queryParamMap.has("recover") ? "reset" : "signIn",
  );
  protected readonly email = signal("");
  protected readonly pending = signal(false);
  protected readonly failed = signal(false);

  protected readonly heading = computed(() => {
    const language = this.language();
    const view = this.view();
    if (view === "signIn") return language.login;
    if (view === "reset") return language.resetPassword;
    return language.accessText.sent;
  });

  protected readonly lead = computed(() => {
    const text = this.language().accessText;
    const view = this.view();
    if (view === "signIn") return text.lead;
    if (view === "reset") return text.resetLead;
    return undefined;
  });

  protected signIn(credentials: Credentials): void {
    this.failed.set(false);
    this.pending.set(true);
    this.auth
      .login(credentials)
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe({
        next: () => void this.router.navigate(["/dashboard"]),
        error: () => this.failed.set(true),
      });
  }

  protected requestLink(email: string): void {
    this.failed.set(false);
    this.pending.set(true);
    this.emails
      .requestPasswordReset(email)
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe({
        next: () => this.switchTo("sent", email),
        error: () => this.failed.set(true),
      });
  }

  protected switchTo(view: View, email: string): void {
    this.email.set(email);
    this.failed.set(false);
    this.view.set(view);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>("h1")?.focus(), {
      injector: this.injector,
    });
  }
}
