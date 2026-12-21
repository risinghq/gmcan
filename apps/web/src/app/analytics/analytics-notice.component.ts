import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  LOCALE_ID,
  afterNextRender,
  computed,
  inject,
} from "@angular/core";

import { AnalyticsService } from "./analytics.service";
import { PROVIDER_NAME } from "./providers";

/** Asks the visitor for permission. It sticks to the bottom and takes its own space, so it never covers the footer. */
@Component({
  selector: "app-analytics-notice",
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: "region", "aria-labelledby": "analytics-notice-title", tabindex: "-1" },
  template: `
    <div class="body">
      <p id="analytics-notice-title" class="title" i18n>¿Podemos contar tu visita?</p>
      <p class="text">
        <span i18n
          >Usamos {{ names() }} para saber qué páginas sirven y cuáles mejorar. Para eso se guardan cookies en tu
          navegador.</span
        >&ngsp;
        @if (recordsUse()) {
          <span i18n>También graba los clics y el recorrido por la página.</span>
        }
      </p>
    </div>
    <div class="choices">
      <button type="button" class="button button-outline" (click)="analytics.answer(false)" i18n>Rechazar</button>
      <button type="button" class="button button-outline" (click)="analytics.answer(true)" i18n>Aceptar</button>
    </div>
  `,
  styleUrl: "./analytics-notice.component.scss",
})
export class AnalyticsNoticeComponent {
  protected readonly analytics = inject(AnalyticsService);
  private readonly list = new Intl.ListFormat(inject(LOCALE_ID), { type: "conjunction" });

  protected readonly names = computed(() =>
    this.list.format(this.analytics.asksFor().map((provider) => PROVIDER_NAME[provider])),
  );
  protected readonly recordsUse = computed(() => this.analytics.asksFor().includes("clarity"));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Reopened from the footer, the question takes the focus. On a first visit it must not.
    const reopened = this.analytics.canReconsider();
    afterNextRender(() => {
      if (reopened) host.focus();
    });
  }
}
