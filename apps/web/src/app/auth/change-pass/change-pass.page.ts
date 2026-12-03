import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { ApiClient } from "@app/shared/services/api-client";
import { EmailApi } from "@gmcan/contracts/routes";
import { finalize } from "rxjs";

import { AuthFrameComponent } from "../auth-frame.component";
import { NewPasswordFormComponent } from "./new-password-form.component";

type State = "verifying" | "incompleteLink" | "expiredLink" | "ready" | "saved";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthFrameComponent, NewPasswordFormComponent, RouterLink],
  templateUrl: "./change-pass.page.html",
  styleUrl: "./change-pass.page.scss",
})
export default class ChangePasswordPage implements OnInit {
  private readonly api = inject(ApiClient);
  private readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get("token");

  protected readonly state = signal<State>("verifying");
  protected readonly pending = signal(false);
  protected readonly failed = signal(false);

  protected readonly heading = computed(() => {
    const state = this.state();
    if (state === "saved") return $localize`Contraseña guardada`;
    if (state === "incompleteLink" || state === "expiredLink") return $localize`El enlace no es válido`;
    return $localize`Restablecer contraseña`;
  });

  ngOnInit(): void {
    if (!this.token) {
      this.state.set("incompleteLink");
      return;
    }

    this.api.call(EmailApi.endpoints.verifyReset, { body: { token: this.token } }).subscribe({
      next: () => this.state.set("ready"),
      error: () => this.state.set("expiredLink"),
    });
  }

  protected save(password: string): void {
    if (!this.token) return;

    this.failed.set(false);
    this.pending.set(true);
    this.api
      .call(EmailApi.endpoints.confirmReset, { body: { token: this.token, newPassword: password } })
      .pipe(finalize(() => this.pending.set(false)))
      .subscribe({
        next: () => this.state.set("saved"),
        error: () => this.failed.set(true),
      });
  }
}
