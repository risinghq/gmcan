import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from "@angular/cdk/drag-drop";
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { type FieldTree, form, FormField, FormRoot } from "@angular/forms/signals";
import { CheckGroupComponent } from "@app/dashboard/components/check-group.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import type { PublicEvent } from "@gmcan/contracts/public";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { AdminPublicationsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { type AuthorRow, authorRow, publicationFields, publicationRules, toPublicationWrite } from "./publication-form";

interface KindCopy {
  noun: string;
}

const KINDS: Record<PublicationKindCode, KindCopy> = {
  journal_article: { noun: "artículo" },
  thesis: { noun: "tesis" },
  conference_paper: { noun: "resumen" },
};

@Component({
  selector: "app-publication-page",
  imports: [
    FormRoot,
    FormField,
    ContentFormComponent,
    CheckGroupComponent,
    IconComponent,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./publication.page.scss"],
  templateUrl: "./publication.page.html",
})
export default class PublicationPage implements HasUnsavedChanges {
  readonly kind = input.required<PublicationKindCode>();
  /** The list the form was opened from: the kind's admin list or the member's own. */
  readonly list = input.required<string>();
  readonly item = input<AdminPublication | null>(null);
  readonly authorCandidates = input.required<AuthorCandidate[]>();
  readonly events = input<PublicEvent[]>([]);
  readonly researchLines = input<NamedOption[]>([]);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  readonly lookup = inject(LookupService);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly edit = draft(() => publicationFields(this.item(), this.authorCandidates()));
  readonly form = form(
    this.edit.value,
    publicationRules(() => this.kind()),
  );
  readonly authorCount = computed(() => this.form.authors().value().length);
  readonly copy = computed(() => KINDS[this.kind()]);
  readonly saving = signal(false);
  readonly file = signal<File | null>(null);

  isDirty(): boolean {
    return this.edit.changed() || this.file() !== null;
  }

  unlink(row: FieldTree<AuthorRow>): void {
    row.memberId().value.set(null);
  }

  addAuthor(): void {
    this.editAuthors((rows) => [...rows, authorRow()]);
  }

  removeAuthor(index: number): void {
    this.editAuthors((rows) => rows.toSpliced(index, 1));
  }

  moveUp(index: number): void {
    this.moveAuthor(index, index - 1);
  }

  dropAuthor({ previousIndex, currentIndex }: CdkDragDrop<unknown>): void {
    this.moveAuthor(previousIndex, currentIndex);
  }

  pick(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  save(): Promise<void> {
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const body = toPublicationWrite(this.form().value(), this.kind(), this.authorCandidates());
        const file = this.file();
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(this.api.call(AdminPublicationsApi.endpoints.create, { body, file }));
        else await firstValueFrom(this.api.call(AdminPublicationsApi.endpoints.update, { params: { id }, body, file }));
        this.edit.commit();
        this.form().reset();
        this.file.set(null);
      },
      success: this.item() ? "Publicación actualizada" : "Publicación agregada",
      failure: "No se pudo guardar la publicación",
      returnTo: this.list(),
    });
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    const noun = this.copy().noun;
    if (!(await this.flow.confirmDelete(`Eliminar ${noun}`, `¿Estás seguro que deseas eliminar este ${noun}?`))) {
      return;
    }
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminPublicationsApi.endpoints.remove, { params: { id } }));
        this.edit.commit();
        this.form().reset();
      },
      success: "Publicación eliminada",
      failure: "No se pudo eliminar la publicación",
      returnTo: this.list(),
    });
  }

  private moveAuthor(from: number, to: number): void {
    if (from === to) return;

    this.editAuthors((rows) => {
      const next = [...rows];
      moveItemInArray(next, from, to);
      return next;
    });
  }

  private editAuthors(edit: (rows: AuthorRow[]) => AuthorRow[]): void {
    this.form.authors().value.update(edit);
  }
}
