import { Dialog } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { CheckGroupComponent } from "@app/dashboard/components/check-group.component";
import { confirmAction } from "@app/dashboard/forms/confirm-dialog.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { personName } from "@app/shared/utils/person-name";
import type { AdminMemberListItem } from "@gmcan/contracts/admin";
import type { AdminProject } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import type { ProjectStatusCode } from "@gmcan/contracts/public";
import { AdminProjectsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { projectFields, projectRules, toProjectWrite } from "./project-form";
import { isOngoing, projectListUrl, projectStatusOf } from "./project-status";

@Component({
  selector: "app-project-page",
  imports: [FormRoot, FormField, ContentFormComponent, CheckGroupComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./project.page.scss"],
  templateUrl: "./project.page.html",
})
export default class ProjectPage implements HasUnsavedChanges {
  readonly item = input<AdminProject | null>(null);
  readonly members = input.required<AdminMemberListItem[]>();
  readonly researchLines = input.required<NamedOption[]>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  private readonly dialog = inject(Dialog);
  private readonly lookup = inject(LookupService);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly name = personName;
  readonly fundingSources = computed(() => this.lookup.fundingSources());
  readonly currencies = computed(() => this.lookup.currencies());
  readonly memberOptions = computed(() =>
    this.members()
      .map((member) => ({ id: member.id, name: personName(member) }))
      .toSorted((a, b) => a.name.localeCompare(b.name)),
  );
  readonly status = computed<ProjectStatusCode>(() => this.item()?.statusCode ?? "active");
  readonly concluded = computed(() => !isOngoing(this.status()));
  readonly listPath = computed(() => projectListUrl(projectStatusOf(this.status())));
  readonly saving = signal(false);
  readonly edit = draft(() => projectFields(this.item()));
  readonly form = form(
    this.edit.value,
    projectRules(() => this.concluded()),
  );

  isDirty(): boolean {
    return this.edit.changed();
  }

  save(): Promise<void> {
    return this.write(this.status(), this.item() ? "Proyecto actualizado" : "Proyecto agregado");
  }

  async toggleConcluded(): Promise<void> {
    const conclude = !this.concluded();
    const confirmed = await confirmAction(this.dialog, {
      title: conclude ? "Concluir proyecto" : "Reactivar proyecto",
      text: conclude
        ? "¿Estás seguro que deseas marcar este proyecto como concluido?"
        : "¿Estás seguro que deseas volver a poner este proyecto en ejecución?",
      confirm: conclude ? "Sí, concluir" : "Sí, reactivar",
      dismiss: "No, cancelar",
    });
    if (!confirmed) return;
    await this.write(conclude ? "completed" : "active", conclude ? "Proyecto concluido" : "Proyecto reactivado");
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar proyecto", "¿Estás seguro que deseas eliminar este proyecto?"))) {
      return;
    }
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminProjectsApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Proyecto eliminado",
      failure: "No se pudo eliminar el proyecto",
      returnTo: this.listPath(),
    });
  }

  private write(statusCode: ProjectStatusCode, success: string): Promise<void> {
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const body = toProjectWrite(this.form().value(), statusCode);
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminProjectsApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminProjectsApi.endpoints.update, { params: { id }, body }));
        this.edit.commit();
        this.form().reset();
      },
      success: success,
      failure: "No se pudo guardar el proyecto",
      returnTo: projectListUrl(projectStatusOf(statusCode)),
    });
  }
}
