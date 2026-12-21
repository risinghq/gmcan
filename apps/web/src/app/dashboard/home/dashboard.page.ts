import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { RouterLink } from "@angular/router";
import { enabledProviders } from "@app/analytics/providers";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import type { IconName } from "@app/shared/components/icon/icons";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthzService } from "@app/shared/services/authz.service";
import type { DashboardCount } from "@gmcan/contracts/admin";
import type { Permission } from "@gmcan/contracts/admin";
import { AdminAnalyticsApi, AdminDashboardApi } from "@gmcan/contracts/routes";
import { ArcElement, type ChartDataset, type ChartOptions, PieController, Tooltip } from "chart.js";
import { BaseChartDirective, provideCharts } from "ng2-charts";
import { EMPTY } from "rxjs";

import { ANALYTICS_FORM, LIST } from "../paths";

const PALETTE = [
  "rgba(13,56,0,1)",
  "rgba(0,107,46,1)",
  "rgba(0,163,58,1)",
  "rgba(92,214,92,1)",
  "rgba(179,237,176,1)",
  "rgba(118,140,122,1)",
];

interface Action {
  path: string;
  icon: IconName;
  title: string;
  text: string;
  capability?: Permission;
}

const ACTIONS: Action[] = [
  {
    path: LIST.news,
    icon: "news",
    title: "Gestionar noticias",
    text: "Puedes crear, editar o eliminar una noticia.",
    capability: "news.write",
  },
  {
    path: LIST.members,
    icon: "users",
    title: "Gestionar miembros del grupo",
    text: "Puedes crear, editar o eliminar a un miembro del grupo.",
    capability: "members.read",
  },
  {
    path: LIST.articles,
    icon: "article",
    title: "Gestionar publicaciones",
    text: "Puedes crear, editar o eliminar una publicación del grupo.",
    capability: "publications.write",
  },
  {
    path: LIST.projects,
    icon: "briefcase",
    title: "Gestionar proyectos",
    text: "Puedes crear, editar o eliminar un proyecto del grupo.",
    capability: "projects.write",
  },
  {
    path: LIST.content,
    icon: "file-description",
    title: "Gestionar contenidos",
    text: "Puedes modificar algunos contenidos de la plataforma.",
    capability: "content.write",
  },
  {
    path: LIST.profile,
    icon: "user",
    title: "Gestionar perfil",
    text: "Puedes actualizar tu información personal.",
  },
];

function chart(items: DashboardCount[], label: string, style: Partial<ChartDataset>) {
  return {
    total: items.reduce((sum, item) => sum + item.count, 0),
    legend: items.map((item, index) => ({ ...item, color: PALETTE[index % PALETTE.length] })),
    labels: items.map((item) => item.label),
    datasets: [{ ...style, data: items.map((item) => item.count), label }] as ChartDataset[],
  };
}

function bars(items: DashboardCount[]) {
  const longest = Math.max(1, ...items.map((item) => item.count));
  return {
    total: items.reduce((sum, item) => sum + item.count, 0),
    rows: items.map((item) => ({ ...item, share: (item.count / longest) * 100 })),
  };
}

@Component({
  selector: "app-dashboard",
  templateUrl: "./dashboard.page.html",
  styleUrl: "./dashboard.page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, IconComponent, BaseChartDirective],
  providers: [
    provideCharts({
      registerables: [PieController, ArcElement, Tooltip],
    }),
  ],
})
export default class DashboardPage {
  private readonly authz = inject(AuthzService);

  readonly analytics = computed(() => this.authz.can("analytics.read"));
  readonly actions = computed(() =>
    ACTIONS.filter((action) => !action.capability || this.authz.can(action.capability)),
  );

  /** Only an analytics reader sees the charts, so nobody else asks for the summary. */
  private readonly summary = toSignal(
    this.analytics() ? inject(ApiClient).call(AdminDashboardApi.endpoints.summary) : EMPTY,
  );

  /** Undefined while the settings load, so the card does not claim that nothing counts the visits. */
  private readonly visits = toSignal(
    this.analytics() ? inject(ApiClient).call(AdminAnalyticsApi.endpoints.get) : EMPTY,
  );
  readonly counters = computed(() => {
    const settings = this.visits();
    return settings && enabledProviders(settings);
  });
  readonly choosesCounters = computed(() => this.authz.can("analytics.write"));
  protected readonly analyticsForm = ANALYTICS_FORM;

  readonly members = computed(() =>
    chart(this.summary()?.membersByType ?? [], "Miembros", {
      backgroundColor: PALETTE,
      hoverBackgroundColor: PALETTE.map((color) => color.replace(",1)", ",0.8)")),
      borderWidth: 2,
    }),
  );

  readonly publications = computed(() => bars(this.summary()?.publicationsByKind ?? []));

  readonly membersChartOptions: ChartOptions = { responsive: true };
}
