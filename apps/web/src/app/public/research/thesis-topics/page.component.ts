import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { PageHeaderComponent } from "@app/public/components/page-header.component";
import { JOIN_LINK } from "@app/public/site-map";

import type { ResearchViewModel } from "../types";
import { TopicGroupComponent } from "./topic-group.component";

@Component({
  selector: "app-thesis-topics-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PageHeaderComponent, RouterLink, TopicGroupComponent],
  template: `
    <app-page-header
      i18n-heading
      heading="Temas de tesis abiertos"
      i18n-lead
      lead="Temas disponibles para tesis de pregrado y posgrado. Si uno te interesa, escríbenos indicando el tema y tu nivel de estudios."
    />
    @for (line of lines(); track line.id) {
      <app-topic-group [line]="line" />
    }
    <aside>
      <p i18n>¿Te interesa un tema? Indica cuál en el formulario y te responderá un investigador de esa línea.</p>
      <a class="button button-primary" [routerLink]="joinPath" i18n>Ir al formulario de contacto</a>
    </aside>
  `,
  styles: `
    :host {
      display: block;
    }

    aside {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 16px 32px;
      margin-top: 56px;
      padding: 24px 28px;
      border-radius: var(--radius);
      background: var(--band);
    }

    p {
      max-width: 56ch;
      margin: 0;
      font-size: 16px;
      line-height: 1.6;
      color: var(--text-2);
      text-wrap: pretty;
    }
  `,
})
export default class ThesisTopicsPageComponent {
  protected readonly joinPath = JOIN_LINK.path;

  readonly research = input.required<ResearchViewModel>();

  protected readonly lines = computed(() => this.research().lines.filter((line) => line.thesisTopics.length > 0));
}
