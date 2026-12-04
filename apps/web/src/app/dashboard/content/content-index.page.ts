import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { IconComponent } from "@app/shared/components/icon/icon.component";

import { ABOUT_FORM, GROUP_FORM, LIST } from "../paths";

interface Destination {
  path: string;
  title: string;
  text: string;
}

interface Group {
  heading: string;
  destinations: Destination[];
}

const GROUPS: Group[] = [
  {
    heading: "Páginas",
    destinations: [
      {
        path: GROUP_FORM,
        title: "Grupo",
        text: "Logos, contacto, presentación, instalaciones y las secciones Publicaciones y Proyectos.",
      },
      {
        path: ABOUT_FORM,
        title: "¿Quiénes somos?",
        text: "Imagen del equipo, introducción, descripción, objetivos y servicios.",
      },
    ],
  },
  {
    heading: "Listas",
    destinations: [
      {
        path: LIST.researchLines,
        title: "Líneas de investigación",
        text: "Tema, figura, sistemas estudiados, métodos y temas de tesis abiertos.",
      },
      { path: LIST.methods, title: "Métodos", text: "Resumen, fundamento, figura y programas de cada método." },
      { path: LIST.equipment, title: "Equipos", text: "CPU, GPU, memoria y almacenamiento de cada equipo." },
      { path: LIST.software, title: "Software", text: "Descripción y enlace de cada programa." },
    ],
  },
];

/** Everything the group publishes besides news, members and publications, one link each. */
@Component({
  selector: "app-content-index",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent],
  template: `
    @for (group of groups; track group.heading) {
      <section [attr.aria-labelledby]="'content-' + $index">
        <h2 class="content-heading" [id]="'content-' + $index">{{ group.heading }}</h2>
        <ul class="link-list">
          @for (destination of group.destinations; track destination.path) {
            <li>
              <a class="link-row" [routerLink]="destination.path">
                <span class="link-row-body">
                  <span class="link-row-title">{{ destination.title }}</span>
                  <span class="link-row-text">{{ destination.text }}</span>
                </span>
                <app-icon class="link-row-chevron" name="chevron-right" />
              </a>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 40px;
      max-width: 720px;
    }

    .content-heading {
      margin: 0;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--rule);
      font-size: 14px;
      font-weight: 600;
      color: var(--text-3);
    }
  `,
})
export default class ContentIndexPage {
  protected readonly groups = GROUPS;
}
