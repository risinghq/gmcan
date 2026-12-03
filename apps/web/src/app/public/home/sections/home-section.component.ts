import { ChangeDetectionStrategy, Component, input } from "@angular/core";

@Component({
  selector: "app-home-section",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section [attr.aria-labelledby]="headingId()">
      <div class="head">
        <h2 [id]="headingId()">
          @if (lead(); as lead) {
            <span class="lead-in" [class.accent]="leadTone() === 'accent'">{{ lead }}</span>&ngsp;
          }
          {{ heading() }}
        </h2>
        <ng-content select="[sectionLinks]" />
      </div>
      <ng-content />
    </section>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--section-start, 56px) var(--page-gutter) 56px;

      @media (min-width: 961px) {
        padding-block: var(--section-start, 80px) 80px;
      }
    }

    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px 24px;
      margin-bottom: 32px;
    }

    h2 {
      margin: 0;
      font-size: 26px;
      font-weight: 700;
      line-height: 1.2;
      color: var(--ink);

      @media (min-width: 961px) {
        font-size: 36px;
      }
    }
  `,
})
export class HomeSectionComponent {
  readonly heading = input.required<string>();
  readonly headingId = input.required<string>();
  readonly lead = input<string>();
  readonly leadTone = input<"muted" | "accent">("muted");
}
