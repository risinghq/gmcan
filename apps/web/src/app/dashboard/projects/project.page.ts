import { ChangeDetectionStrategy, Component, type OnInit, computed, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule, Validators } from "@angular/forms";
import { MatOption, provideNativeDateAdapter } from "@angular/material/core";
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatFormField, MatSuffix } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { MatSelect } from "@angular/material/select";
import { confirmAction } from "@app/dashboard/forms/confirm-dialog.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import { personName } from "@app/shared/utils/person-name";
import type { AdminMemberListItem } from "@gmcan/contracts/admin";
import type { AdminProject } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import type { ProjectStatusCode } from "@gmcan/contracts/public";
import { AdminProjectsApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { projectForm, projectValue, toProjectWrite } from "./project-form";
import { isOngoing, projectListUrl, projectStatusOf } from "./project-status";

@Component({
  selector: "app-project-page",
  imports: [
    ReactiveFormsModule,
    ContentFormComponent,
    MatFormField,
    MatInput,
    MatSuffix,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatSelect,
    MatOption,
  ],
  providers: [provideNativeDateAdapter()],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./project.page.scss"],
  templateUrl: "./project.page.html",
})
export default class ProjectPage implements OnInit, HasUnsavedChanges {
  readonly item = input<AdminProject | null>(null);
  readonly members = input.required<AdminMemberListItem[]>();
  readonly researchLines = input.required<NamedOption[]>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  private readonly dialog = inject(MatDialog);
  private readonly lookup = inject(LookupService);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly name = personName;
  readonly fundingSources = computed(() => this.lookup.fundingSources());
  readonly currencies = computed(() => this.lookup.currencies());
  readonly sortedMembers = computed(() =>
    this.members().toSorted((a, b) => personName(a).localeCompare(personName(b))),
  );
  readonly form = projectForm();
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly status = computed<ProjectStatusCode>(() => this.item()?.statusCode ?? "active");
  readonly concluded = computed(() => !isOngoing(this.status()));
  readonly listPath = computed(() => projectListUrl(projectStatusOf(this.status())));
  readonly saving = signal(false);

  ngOnInit(): void {
    const item = this.item();
    if (item) {
      this.form.patchValue(projectValue(item));
      if (this.concluded()) this.form.controls.endDate.addValidators(Validators.required);
    }
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty;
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
        this.form.markAsPristine();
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
        const body = toProjectWrite(this.form.getRawValue(), statusCode);
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminProjectsApi.endpoints.create, { body }));
        else await firstValueFrom(this.api.call(AdminProjectsApi.endpoints.update, { params: { id }, body }));
        this.form.markAsPristine();
      },
      success: success,
      failure: "No se pudo guardar el proyecto",
      returnTo: projectListUrl(projectStatusOf(statusCode)),
    });
  }
}
