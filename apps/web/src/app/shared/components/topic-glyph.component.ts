import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { LINE_GLYPHS, type LineGlyph, type TopicGlyph } from "@gmcan/contracts/public";

const LINE_SET: ReadonlySet<TopicGlyph> = new Set<LineGlyph>(LINE_GLYPHS);
const MONTE_CARLO_FILLED = new Set([1, 4, 6, 9, 10, 13, 15, 18, 20, 23, 26, 28, 31]);
const MONTE_CARLO_CELLS = Array.from({ length: 32 }, (_, i) => ({
  x: 13 + (i % 8) * 10,
  y: 13 + Math.floor(i / 8) * 10,
  filled: MONTE_CARLO_FILLED.has(i),
}));

@Component({
  selector: "app-topic-glyph",
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg [attr.viewBox]="viewBox()" aria-hidden="true" focusable="false">
      @switch (glyph()) {
        @case ("nanoparticles") {
          <g class="line-stroke paper">
            <circle cx="18" cy="13.6" r="6" />
            <circle cx="30" cy="13.6" r="6" />
            <circle cx="12" cy="24" r="6" />
            <circle cx="36" cy="24" r="6" />
            <circle cx="18" cy="34.4" r="6" />
            <circle cx="30" cy="34.4" r="6" />
            <circle class="solid" cx="24" cy="24" r="6" />
          </g>
        }
        @case ("hexagonal") {
          <g class="line-stroke paper" stroke-linejoin="round">
            <polygon points="16.2,9 24,13.5 24,22.5 16.2,27 8.4,22.5 8.4,13.5" />
            <polygon points="31.8,9 39.6,13.5 39.6,22.5 31.8,27 24,22.5 24,13.5" />
            <polygon class="solid" points="24,22.5 31.8,27 31.8,36 24,40.5 16.2,36 16.2,27" />
          </g>
        }
        @case ("magnetism") {
          <g class="line-stroke" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 38V11M8 15l4-4 4 4" />
            <path d="M24 38V11M20 15l4-4 4 4" />
            <path d="M36 38V11M32 15l4-4 4 4" />
          </g>
          <g class="dot">
            <circle cx="12" cy="38" r="3" />
            <circle cx="24" cy="38" r="3" />
            <circle cx="36" cy="38" r="3" />
          </g>
        }
        @case ("molecular-dynamics") {
          <g class="atom">
            <circle cx="22" cy="34" r="7" />
            <circle cx="50" cy="20" r="7" />
            <circle cx="72" cy="38" r="7" />
          </g>
          <g class="velocity" fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path d="M29 31l12-5M37 24l4 2-2 4" />
            <path d="M57 18l13-6M66 10l4 2-2 4" />
            <path d="M79 41l9 6M84 48l4-1-1-4" />
          </g>
        }
        @case ("density-functional") {
          <g class="shell" fill="none">
            <ellipse cx="48" cy="28" rx="40" ry="23" stroke-opacity=".3" />
            <ellipse cx="48" cy="28" rx="28" ry="16" stroke-opacity=".55" />
            <ellipse cx="48" cy="28" rx="15" ry="9" />
          </g>
          <circle class="nucleus" cx="48" cy="28" r="3" />
        }
        @case ("monte-carlo") {
          <g class="lattice">
            @for (cell of cells; track $index) {
              <circle [attr.cx]="cell.x" [attr.cy]="cell.y" r="3" [class.solid]="cell.filled" />
            }
          </g>
        }
        @case ("spin-dynamics") {
          <g fill="none" stroke-linecap="round" stroke-linejoin="round">
            <path class="axis" d="M48 50V6" />
            <ellipse class="precession" cx="48" cy="14" rx="18" ry="5" />
            <path class="spin" d="M48 50L65 15M60 17l5-2 1 5" />
          </g>
          <circle class="dot" cx="48" cy="50" r="3" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: block;
    }

    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .line-stroke {
      stroke: var(--green);
      stroke-width: 1.75;
    }

    .paper,
    .lattice {
      fill: #fff;
    }

    .solid,
    .dot {
      fill: var(--green);
    }

    .atom {
      fill: var(--green-faint);
      stroke: var(--green);
      stroke-width: 1.5;
    }

    .velocity {
      stroke: var(--ink);
      stroke-width: 1.25;
    }

    .shell {
      stroke: var(--green);
      stroke-width: 1.5;
    }

    .nucleus {
      fill: var(--ink);
    }

    .lattice {
      stroke: var(--green);
      stroke-width: 1.25;
    }

    .axis {
      stroke: var(--text-3);
      stroke-width: 1;
      stroke-dasharray: 2 3;
    }

    .precession {
      stroke: var(--green);
      stroke-width: 1.25;
      stroke-dasharray: 3 3;
    }

    .spin {
      stroke: var(--ink);
      stroke-width: 1.75;
    }
  `,
})
export class TopicGlyphComponent {
  readonly glyph = input.required<TopicGlyph>();

  protected readonly cells = MONTE_CARLO_CELLS;
  protected readonly viewBox = computed(() => (LINE_SET.has(this.glyph()) ? "0 0 48 48" : "0 0 96 56"));
}
