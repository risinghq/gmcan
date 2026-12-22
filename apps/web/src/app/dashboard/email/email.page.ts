import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { fieldProblem, filledEmail } from "@app/shared/form-rules";
import { ApiClient } from "@app/shared/services/api-client";
import type { EmailSettings } from "@gmcan/contracts/admin";
import { AdminEmailApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { LIST } from "../paths";

/** Lets an administrator choose who receives the applications of the join page. */
@Component({
  selector: "app-email-page",
  imports: [FormRoot, FormField, ContentFormComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./email.page.scss"],
  templateUrl: "./email.page.html",
})
export default class EmailPage implements HasUnsavedChanges {
  readonly settings = input.required<EmailSettings>();

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  protected readonly home = LIST.home;
  protected readonly problem = fieldProblem;

  readonly edit = draft(() => ({ applicationRecipient: this.settings().applicationRecipient ?? "" }));
  readonly form = form(this.edit.value, (settings) => filledEmail(settings.applicationRecipient));
  readonly saving = signal(false);

  isDirty(): boolean {
    return this.edit.changed();
  }

  save(): Promise<void> {
    const body = { applicationRecipient: this.form().value().applicationRecipient.trim() };
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminEmailApi.endpoints.update, { body }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Correo actualizado",
      failure: "No se pudo guardar el correo",
      returnTo: LIST.home,
    });
  }
}
