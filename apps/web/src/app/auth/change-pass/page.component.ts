import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { EmailService } from "@app/shared/services/email.service";
import { SessionService } from "@app/shared/services/session.service";
import { finalize } from "rxjs";

import { AuthFrameComponent } from "../auth-frame.component";
import { NewPasswordFormComponent } from "./new-password-form.component";

type State = "verifying" | "incompleteLink" | "expiredLink" | "ready" | "saved";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthFrameComponent, NewPasswordFormComponent, RouterLink],
  template: `
    @let text = language().accessText;
    <app-auth-frame back="/login" [backLabel]="text.backToSignIn" [heading]="heading()">
      @switch (state()) {
        @case ("verifying") {
          <p class="message" role="status">{{ text.verifying }}</p>
        }
        @case ("ready") {
          <app-new-password-form [pending]="pending()" [failed]="failed()" (save)="save($event)" />
        }
        @case ("saved") {
          <p class="message" role="status">{{ text.savedText }}</p>
          <a class="button button-primary" routerLink="/login">{{ text.signIn }}</a>
        }
        @default {
          <p class="message" role="alert">{{ linkProblem() }}</p>
          <a class="button button-primary" routerLink="/login" [queryParams]="{ recover: 1 }">{{ text.newLink }}</a>
        }
      }
    </app-auth-frame>
  `,
  styles: `
    .message {
      margin: 8px 0 0;
      font-size: 15px;
      line-height: 1.5;
      color: var(--text-3);
    }

    .button-primary {
      width: 100%;
      min-height: 48px;
      margin-top: 28px;
      font-size: 16px;
    }
  `,
})
export default class ChangePasswordPage implements OnInit {
  private readonly emails = inject(EmailService);
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get("token");

  protected readonly language = inject(SessionService).language;
  protected readonly state = signal<State>("verifying");
  protected readonly pending = signal(false);
  protected readonly failed = signal(false);

  protected readonly heading = computed(() => {
    const language = this.language();
    const state = this.state();
    if (state === "saved") return language.accessText.saved;
    if (state === "incompleteLink" || state === "expiredLink") return language.accessText.badLink;
    return language.resetPassword;
  });

  protected readonly linkProblem = computed(() => {
    const text = this.language().accessText;
    return this.state() === "incompleteLink" ? text.incompleteLink : text.expiredLink;
  });

  ngOnInit(): void {
    if (!this.token) {
      this.state.set("incompleteLink");
      return;
    }

    this.emails.verifyResetToken(this.token).subscribe({
      next: () => this.state.set("ready"),
      error: () => this.state.set("expiredLink"),
    });
  }

  protected save(password: string): void {
    if (!this.token) return;

    this.failed.set(false);
    this.pending.set(true);
    this.emails
      .resetPassword(this.token, password)
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe({
        next: () => this.state.set("saved"),
        error: () => this.failed.set(true),
      });
  }
}
