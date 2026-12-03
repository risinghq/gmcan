import { Dialog, type DialogRef } from "@angular/cdk/dialog";
import { BreakpointObserver } from "@angular/cdk/layout";
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from "@angular/cdk/menu";
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  type OnInit,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { NavigationEnd, Router, RouterLink, RouterOutlet } from "@angular/router";
import type { ToolbarBadge } from "@app/dashboard/dashboard.route-data";
import { confirmAction } from "@app/dashboard/forms/confirm-dialog.component";
import { AvatarComponent } from "@app/shared/components/avatar.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { drawerConfig } from "@app/shared/overlay/overlay-config";
import { deepestChild, deriveFromRoute, routeTitle } from "@app/shared/routing/derived-data";
import { AuthService } from "@app/shared/services/auth.service";
import { AuthzService } from "@app/shared/services/authz.service";
import { GroupService } from "@app/shared/services/group.service";
import { UiStateService } from "@app/shared/services/ui-state.service";
import { ToastComponent } from "@app/shared/toast/toast.component";
import { personName } from "@app/shared/utils/person-name";
import { filter, map } from "rxjs";

import { LIST } from "../paths";
import { DashboardNavComponent } from "./dashboard-nav.component";

@Component({
  selector: "app-dashboard-shell",
  templateUrl: "./shell.layout.html",
  styleUrl: "./shell.layout.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AvatarComponent,
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    DashboardNavComponent,
    IconComponent,
    RouterLink,
    RouterOutlet,
    ToastComponent,
  ],
})
export default class DashboardShellLayout implements OnInit {
  private readonly authService = inject(AuthService);
  protected readonly authz = inject(AuthzService);
  private readonly router = inject(Router);
  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);
  private readonly groupService = inject(GroupService);
  private readonly uiState = inject(UiStateService);

  readonly user = this.authService.user;
  readonly userDisplayName = computed(() => {
    const user = this.user();
    return user ? personName(user) : "";
  });
  protected readonly profilePath = LIST.profile;

  readonly dashboardTitle = signal("Dashboard");
  readonly toolbarBadge = signal<ToolbarBadge | null>(null);

  readonly wide = toSignal(
    inject(BreakpointObserver)
      .observe("(min-width: 1280px)")
      .pipe(map((state) => state.matches)),
    { requireSync: true },
  );
  private drawer: DialogRef<unknown, DashboardNavComponent> | null = null;
  readonly drawerOpen = signal(false);

  constructor() {
    effect(() => {
      if (this.wide()) this.drawer?.close();
    });
  }

  ngOnInit(): void {
    this.loadGroup();
    this.syncToolbarTitle();
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => this.syncToolbarTitle());
  }

  openDrawer(): void {
    const ref = this.dialog.open(DashboardNavComponent, drawerConfig(this.injector, "left", "280px", "Menú lateral"));
    this.drawer = ref;
    this.drawerOpen.set(true);
    ref.closed.subscribe(() => {
      this.drawer = null;
      this.drawerOpen.set(false);
    });
  }

  async openDialogLogOff(): Promise<void> {
    const confirmed = await confirmAction(this.dialog, {
      title: "¿Estás seguro de que deseas cerrar la sesión?",
      text: "Los cambios sin guardar se perderán.",
      confirm: "Sí, cerrar sesión",
      dismiss: "No, cancelar",
    });
    if (confirmed) this.logout();
  }

  private loadGroup(): void {
    this.groupService.getGroup().subscribe((group) => {
      this.uiState.setGroupInfo(group);
      this.restoreSession();
    });
  }

  private restoreSession(): void {
    this.authService.tryRestoreSession().subscribe((user) => {
      if (!user) this.logout();
    });
  }

  private logout(): void {
    this.uiState.beginSessionEnd();
    this.authService.logout().subscribe(() => {
      this.router.navigate(["/login"]);
    });
  }

  private syncToolbarTitle(): void {
    const route = deepestChild(this.router.routerState.snapshot.root);
    this.dashboardTitle.set(routeTitle(route) ?? "Dashboard");
    this.toolbarBadge.set(deriveFromRoute<ToolbarBadge>(route, "toolbarBadge") ?? null);
  }
}
