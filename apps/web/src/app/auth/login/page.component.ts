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
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { GroupService } from "@app/shared/services/group.service";
import { EmailApi } from "@gmcan/contracts/routes";
import { finalize, map } from "rxjs";

import { AuthFrameComponent } from "../auth-frame.component";
import { ResetFormComponent } from "./reset-form.component";
import { Credentials, SignInFormComponent } from "./sign-in-form.component";

type View = "signIn" | "reset" | "sent";

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthFrameComponent, ResetFormComponent, SignInFormComponent],
  templateUrl: "./page.component.html",
  styleUrl: "./page.component.scss",
})
export default class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly api = inject(ApiClient);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);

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
    const view = this.view();
    if (view === "signIn") return $localize`Acceso miembros`;
    if (view === "reset") return $localize`Restablecer contraseña`;
    return $localize`Revisa tu correo`;
  });

  protected readonly lead = computed(() => {
    const view = this.view();
    if (view === "signIn") return $localize`Para integrantes del grupo que administran el sitio.`;
    if (view === "reset") {
      return $localize`Escribe el correo con el que ingresas. Te enviaremos un enlace para crear una contraseña nueva.`;
    }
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
    this.api
      .call(EmailApi.endpoints.requestReset, { body: { email } })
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
