import { ChangeDetectionStrategy, Component, inject, input, signal } from "@angular/core";
import { applyEach, form, FormField, FormRoot } from "@angular/forms/signals";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { filled, filledEmail } from "@app/shared/form-rules";
import { GroupService } from "@app/shared/services/group.service";
import type { AdminGroup, AssetSlot } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../../forms/content-form-flow";
import { ContentFormComponent } from "../../forms/content-form.component";
import { LIST } from "../../paths";

type GroupSlot = AssetSlot<"research_group">;

@Component({
  selector: "app-group-page",
  imports: [FormRoot, FormField, ContentFormComponent, ImageFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "../../forms/content-form.scss",
  templateUrl: "./group.page.html",
})
export default class GroupPage implements HasUnsavedChanges {
  readonly group = input.required<AdminGroup>();

  private readonly groups = inject(GroupService);
  private readonly flow = inject(ContentFormFlow);
  protected readonly list = LIST.content;

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly edit = draft(() => {
    const { email, phone, translations } = this.group();
    return { email, phone, translations };
  });
  readonly form = form(this.edit.value, (group) => {
    filledEmail(group.email);
    filled(group.phone);
    applyEach(group.translations, (translation) => {
      filled(translation.summary);
      filled(translation.facilities);
      filled(translation.publicationsSection);
      filled(translation.projectsSection);
    });
  });
  readonly saving = signal(false);
  private readonly images = signal<ReadonlyMap<GroupSlot, File>>(new Map());

  isDirty(): boolean {
    return this.edit.changed() || this.images().size > 0;
  }

  pick(slot: GroupSlot, file: File): void {
    this.images.update((images) => new Map(images).set(slot, file));
  }

  save(): Promise<void> {
    const id = this.group().id;
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.groups.updateGroup(id, this.form().value()));
        await Promise.all(
          [...this.images()].map(async ([slot, file]) => {
            await firstValueFrom(this.groups.uploadAsset(id, slot, file));
            this.images.update((images) => new Map([...images].filter(([picked]) => picked !== slot)));
          }),
        );
        this.edit.commit();
        this.form().reset();
      },
      success: "Grupo actualizado",
      failure: "No se pudo guardar el grupo",
      returnTo: LIST.content,
    });
  }
}
