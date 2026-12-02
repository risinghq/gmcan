import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { SessionService } from "@app/shared/services/session.service";

/** Wraps a password input and toggles it between hidden and plain text. Bind the input's type to `type()`. */
@Component({
  selector: "app-password-reveal",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-content />
    <button type="button" [attr.aria-controls]="controls()" (click)="shown.set(!shown())">
      {{ shown() ? text().hide : text().show }}
    </button>
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }

    :host ::ng-deep .field-control {
      padding-right: 84px;

      &[aria-invalid="true"] {
        padding-right: 83px;
      }
    }

    button {
      position: absolute;
      top: 0;
      right: 0;
      height: 44px;
      padding: 0 14px;
      border: 0;
      background: transparent;
      color: var(--green);
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;

      &:hover {
        color: var(--green-dark);
      }
    }
  `,
})
export class PasswordRevealComponent {
  readonly controls = input.required<string>();

  private readonly language = inject(SessionService).language;
  protected readonly text = computed(() => this.language().accessText);
  protected readonly shown = signal(false);
  readonly type = computed(() => (this.shown() ? "text" : "password"));
}
