import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { IconComponent } from "@app/shared/components/icon/icon.component";

import { ToastService } from "./toast.service";

/** The live region exists before any message, so screen readers announce each one. */
@Component({
  selector: "app-toast",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [IconComponent],
  template: `
    <div role="status" aria-live="polite">
      @for (message of messages(); track message.id) {
        <div class="toast">
          <span>{{ message.text }}</span>
          <button type="button" class="dismiss" aria-label="Cerrar aviso" (click)="toast.dismiss()">
            <app-icon name="x" />
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: "./toast.component.scss",
})
export class ToastComponent {
  protected readonly toast = inject(ToastService);
  protected readonly messages = computed(() => {
    const message = this.toast.message();
    return message ? [message] : [];
  });
}
