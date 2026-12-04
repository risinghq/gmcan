import { DatePipe } from "@angular/common";
import { ChangeDetectionStrategy, Component, computed, inject, signal } from "@angular/core";
import { rxResource } from "@angular/core/rxjs-interop";
import { ContentFormFlow } from "@app/dashboard/forms/content-form-flow";
import { ApiClient } from "@app/shared/services/api-client";
import { Authenticator } from "@app/shared/services/authenticator";
import type { Passkey } from "@gmcan/contracts/admin";
import { AdminAccountApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

function enrolProblem(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError") return "Cancelaste o se acabó el tiempo. Inténtalo de nuevo.";
  if (name === "InvalidStateError") return "Este dispositivo ya tiene una passkey para tu cuenta.";
  return "No se pudo agregar la passkey";
}

@Component({
  selector: "app-passkeys",
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./passkeys.component.html",
  styleUrl: "./passkeys.component.scss",
})
export class PasskeysComponent {
  private readonly api = inject(ApiClient);
  private readonly authenticator = inject(Authenticator);
  private readonly flow = inject(ContentFormFlow);

  readonly supported = this.authenticator.supported();
  readonly busy = signal(false);
  readonly list = rxResource({ stream: () => this.api.call(AdminAccountApi.endpoints.passkeys) });
  readonly passkeys = computed(() => this.list.value() ?? []);

  async add(): Promise<void> {
    this.busy.set(true);
    try {
      const { challengeId, options } = await firstValueFrom(this.api.call(AdminAccountApi.endpoints.passkeyOptions));
      const credential = await this.authenticator.create(options);
      await firstValueFrom(
        this.api.call(AdminAccountApi.endpoints.addPasskey, { body: { challengeId, credential: { ...credential } } }),
      );
      this.list.reload();
      this.flow.notify("Passkey agregada");
    } catch (error) {
      this.flow.notify(enrolProblem(error));
    } finally {
      this.busy.set(false);
    }
  }

  async remove(passkey: Passkey): Promise<void> {
    const confirmed = await this.flow.confirmDelete(
      "¿Quitar esta passkey?",
      "Ya no podrás ingresar con ella. Tu contraseña sigue funcionando.",
    );
    if (!confirmed) return;

    this.busy.set(true);
    try {
      await firstValueFrom(this.api.call(AdminAccountApi.endpoints.removePasskey, { params: { id: passkey.id } }));
      this.list.reload();
      this.flow.notify("Passkey quitada");
    } catch {
      this.flow.notify("No se pudo quitar la passkey");
    } finally {
      this.busy.set(false);
    }
  }
}
