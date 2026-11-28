import { ChangeDetectionStrategy, Component } from "@angular/core";

/** The GMCAN hexagon. Size it with width; recolour it with --mark-light and --mark-dark. */
@Component({
  selector: "app-logo-mark",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { "aria-hidden": "true" },
  template: `
    <svg viewBox="0 0 66 67" focusable="false">
      <polygon class="light" points="0,17 31.5,0.8 31.5,32 0,32" />
      <polygon class="dark" points="34.5,0.8 66,17 66,32 34.5,32" />
      <polygon class="dark" points="0,35 31.5,35 31.5,66.2 0,50" />
      <polygon class="light" points="34.5,35 66,35 66,50 34.5,66.2" />
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      flex: none;
      width: 40px;
      aspect-ratio: 66 / 67;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .light {
      fill: var(--mark-light, #039300);
    }

    .dark {
      fill: var(--mark-dark, #006400);
    }
  `,
})
export class LogoMarkComponent {}
