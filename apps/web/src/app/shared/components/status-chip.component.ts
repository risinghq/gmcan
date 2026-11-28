import { ChangeDetectionStrategy, Component, input } from "@angular/core";

export type StatusTone = "ready" | "draft" | "muted";

/** A pill that colors a record's state: ready to show, still a draft, or out of view. */
@Component({
  selector: "app-status-chip, button[appStatusChip]",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "[class]": "tone()" },
  template: `<ng-content />`,
  styles: `
    :host {
      display: inline-block;
      padding: 6px 10px;
      border: 0;
      border-radius: 999px;
      font: inherit;
      font-size: 12px;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
    }

    :host(button) {
      cursor: pointer;
    }

    :host(.ready) {
      background-color: #dff6e7;
      color: #0e6b32;
    }

    :host(.draft) {
      background-color: #fff0d3;
      color: #8c5000;
    }

    :host(.muted) {
      background-color: #ececec;
      color: #4a4a4a;
    }
  `,
})
export class StatusChipComponent {
  readonly tone = input.required<StatusTone>();
}
