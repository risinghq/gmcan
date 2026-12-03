import {
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginator } from "@angular/material/paginator";
import { MatSort, MatSortHeader } from "@angular/material/sort";
import {
  MatTable,
  MatColumnDef,
  MatHeaderCellDef,
  MatHeaderCell,
  MatCellDef,
  MatCell,
  MatHeaderRowDef,
  MatHeaderRow,
  MatRowDef,
  MatRow,
} from "@angular/material/table";
import { Router } from "@angular/router";
import { EmptyListComponent } from "@app/dashboard/components/empty-list.component";
import { ListToolbarComponent } from "@app/dashboard/components/list-toolbar.component";
import { PersonComponent } from "@app/dashboard/components/person.component";
import { StatusChipComponent } from "@app/dashboard/components/status-chip.component";
import { ListTable } from "@app/dashboard/lists/list-table";
import { PublishabilityDialogComponent } from "@app/dashboard/members/publishability/dialog.component";
import { publishabilityStatus } from "@app/dashboard/members/publishability/utils";
import { type TabLink, TabLinksComponent } from "@app/shared/components/tab-links.component";
import { ApiClient } from "@app/shared/services/api-client";
import { personName } from "@app/shared/utils/person-name";
import type { AdminMemberListItem } from "@gmcan/contracts/admin";
import { AdminMembersApi } from "@gmcan/contracts/routes";

import { LIST, item, newItem } from "../../paths";
import { MEMBER_STATUSES, type MemberStatus, memberStatus, memberStatusOf } from "../member-status";

const TAB_LABELS: Record<MemberStatus, string> = { active: "Activos", former: "Antiguos" };
const EMPTY_LABELS: Record<MemberStatus, string> = { active: "activos", former: "antiguos" };

@Component({
  selector: "app-member-list",
  templateUrl: "./member-list.page.html",
  styleUrl: "./member-list.page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ListToolbarComponent,
    StatusChipComponent,
    EmptyListComponent,
    PersonComponent,
    TabLinksComponent,
    MatTable,
    MatSort,
    MatColumnDef,
    MatHeaderCellDef,
    MatHeaderCell,
    MatSortHeader,
    MatCellDef,
    MatCell,
    MatHeaderRowDef,
    MatHeaderRow,
    MatRowDef,
    MatRow,
    MatPaginator,
  ],
})
export default class MemberListPage implements AfterViewInit {
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  readonly status = input<string>();

  protected readonly current = computed(() => memberStatus(this.status()));
  private readonly members = toSignal(inject(ApiClient).call(AdminMembersApi.endpoints.list), { initialValue: [] });

  protected readonly tabs = computed((): TabLink[] =>
    MEMBER_STATUSES.map((status) => ({
      label: `${TAB_LABELS[status]} (${this.inStatus(status).length})`,
      queryParams: { status: status === "active" ? null : status },
      current: status === this.current(),
    })),
  );

  protected readonly emptyLabel = computed(() => EMPTY_LABELS[this.current()]);

  /** Former members never reach the public site, so their publication state says nothing. */
  protected readonly displayedColumns = computed(() => [
    "name",
    "memberTypeName",
    "prefixName",
    ...(this.current() === "active" ? ["publishability"] : []),
  ]);

  protected readonly fullName = personName;
  protected readonly publishabilityStatus = publishabilityStatus;
  protected readonly table = new ListTable<AdminMemberListItem>({
    search: (row) => [row.firstName, row.lastName, row.maternalName, row.memberTypeName, row.prefixName, row.email],
    sort: { name: personName },
  });
  private readonly paginator = viewChild.required(MatPaginator);
  private readonly matSort = viewChild.required(MatSort);

  constructor() {
    effect(() => this.table.show(this.inStatus(this.current())));
  }

  ngAfterViewInit(): void {
    this.table.attach(this.matSort(), this.paginator());
  }

  protected addMember(): void {
    this.router.navigateByUrl(newItem(LIST.members));
  }

  protected editMember(id: number): void {
    this.router.navigateByUrl(item(LIST.members, id));
  }

  protected openPublishability(row: AdminMemberListItem, event: Event): void {
    event.stopPropagation();
    this.dialog.open(PublishabilityDialogComponent, {
      width: "560px",
      data: {
        memberName: `${row.firstName} ${row.lastName}`.trim(),
        publishability: row.publishability,
      },
    });
  }

  private inStatus(status: MemberStatus): AdminMemberListItem[] {
    return this.members().filter((member) => memberStatusOf(member.isActive) === status);
  }
}
