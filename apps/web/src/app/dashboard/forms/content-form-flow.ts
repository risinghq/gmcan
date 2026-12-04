import { Dialog } from "@angular/cdk/dialog";
import { Injectable, type WritableSignal, inject } from "@angular/core";
import { Router } from "@angular/router";
import { confirmAction } from "@app/dashboard/forms/confirm-dialog.component";
import { toNavigationAppError } from "@app/shared/errors/app-error";
import { ToastService } from "@app/shared/toast/toast.service";

/** One write of an edit screen: `success` and `failure` are the messages shown after it. */
export interface FormWrite {
  busy: WritableSignal<boolean>;
  work: () => Promise<unknown>;
  success: string;
  failure: string;
  returnTo: string;
}

@Injectable({ providedIn: "root" })
export class ContentFormFlow {
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly dialog = inject(Dialog);

  /**
   * Runs one write with `busy` raised, then reports and goes to `returnTo` on success or reports and
   * stays on failure. `work` must commit the page's draft, or the unsaved-changes guard stops the
   * navigation.
   */
  async run({ busy, work, success, failure, returnTo }: FormWrite): Promise<void> {
    busy.set(true);
    try {
      await work();
      this.notify(success);
      await this.router.navigateByUrl(returnTo);
    } catch (error) {
      this.failed(error, failure);
    } finally {
      busy.set(false);
    }
  }

  private failed(error: unknown, fallback: string): void {
    const { code } = toNavigationAppError(error);
    this.notify(code === "conflict" ? "No se puede eliminar: otros registros lo usan" : fallback);
  }

  confirmDelete(title: string, text: string): Promise<boolean> {
    return confirmAction(this.dialog, { title, text, confirm: "Sí, eliminar", dismiss: "No, cancelar" });
  }

  notify(message: string): void {
    this.toast.show(message);
  }
}
