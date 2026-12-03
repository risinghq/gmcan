import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BackLinkComponent } from "@app/shared/components/back-link.component";
import { LogoMarkComponent } from "@app/shared/components/logo-mark.component";

@Component({
  selector: "app-auth-frame",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLinkComponent, LogoMarkComponent, RouterLink],
  template: `
    <a app-back-link [routerLink]="back()">{{ backLabel() }}</a>
    <main>
      <div class="card">
        <div class="brand"><app-logo-mark />GMCAN</div>
        <h1 tabindex="-1">{{ heading() }}</h1>
        @if (lead(); as lead) {
          <p class="lead">{{ lead }}</p>
        }
        <ng-content />
      </div>
    </main>
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      min-height: 100dvh;
      padding: 16px clamp(16px, 3.4vw, 48px) 48px;
      background: var(--band);
    }

    a[app-back-link] {
      align-self: flex-start;
      font-weight: 600;
      color: var(--green);

      &:hover {
        color: var(--green-dark);
      }
    }

    main {
      display: grid;
      flex: 1;
      place-items: center;
      padding-top: 24px;
    }

    .card {
      width: 100%;
      max-width: 420px;
      padding: 40px clamp(20px, 5vw, 40px);
      border: 1px solid var(--rule);
      border-radius: var(--radius);
      background: #ffffff;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 20px;
      font-weight: 600;
      letter-spacing: 0.02em;
      color: var(--ink);
    }

    app-logo-mark {
      width: 36px;
    }

    h1 {
      margin: 28px 0 0;
      font-size: 26px;
      font-weight: 600;
      line-height: 1.2;
      color: var(--ink);

      &:focus {
        outline: none;
      }
    }

    .lead {
      margin: 8px 0 0;
      font-size: 15px;
      font-weight: 300;
      line-height: 1.5;
      color: var(--text-3);
    }
  `,
})
export class AuthFrameComponent {
  readonly back = input.required<string>();
  readonly backLabel = input.required<string>();
  readonly heading = input.required<string>();
  readonly lead = input<string>();
}
