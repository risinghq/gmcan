import { CdkDrag, type CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from "@angular/cdk/drag-drop";
import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from "@angular/core";
import { type FieldTree, form, FormField, FormRoot } from "@angular/forms/signals";
import { CheckGroupComponent } from "@app/dashboard/components/check-group.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { AuthzService } from "@app/shared/services/authz.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import type { PublicEvent } from "@gmcan/contracts/public";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { AdminOwnPublicationsApi, AdminPublicationsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import {
  type AuthorRow,
  authorRow,
  hasMainAuthor,
  publicationFields,
  publicationRules,
  toPublicationWrite,
} from "./publication-form";

interface KindCopy {
  noun: string;
  /** The noun with "este" or "esta", for the question before a delete. */
  thisOne: string;
}

const KINDS: Record<PublicationKindCode, KindCopy> = {
  journal_article: { noun: "artículo", thisOne: "este artículo" },
  thesis: { noun: "tesis", thisOne: "esta tesis" },
  conference_paper: { noun: "resumen", thisOne: "este resumen" },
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
  /** Whether `list` is the member's own. */
  readonly own = input(false);
  readonly item = input<AdminPublication | null>(null);
  readonly authorCandidates = input.required<AuthorCandidate[]>();
  readonly events = input<PublicEvent[]>([]);
  readonly researchLines = input<NamedOption[]>([]);

  private readonly api = inject(ApiClient);
  private readonly flow = inject(ContentFormFlow);
  readonly lookup = inject(LookupService);
  private readonly authz = inject(AuthzService);
  private readonly user = inject(AuthService).user;

  /** Whether the member may write every publication. The others write only as the main author. */
  readonly manages = computed(() => this.authz.can("publications.write"));

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly edit = draft(() =>
    publicationFields(this.item(), this.authorCandidates(), this.own() ? (this.user()?.id ?? null) : null),
  );
  readonly form = form(
    this.edit.value,
    publicationRules(() => this.kind()),
  );
  readonly authorCount = computed(() => this.form.authors().value().length);
  readonly copy = computed(() => KINDS[this.kind()]);
  readonly editable = computed(() => {
    const item = this.item();
    if (this.manages() || !item) return true;
    return this.isMine(publicationFields(item, this.authorCandidates()).authors);
  });
  /** A member who does not manage publications must stay the main author. */
  readonly mainAuthorLost = computed(() => !this.manages() && !this.isMine(this.form.authors().value()));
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
        const { create, update } = (this.manages() ? AdminPublicationsApi : AdminOwnPublicationsApi).endpoints;
        if (id === undefined) await firstValueFrom(this.api.call(create, { body, file }));
        else await firstValueFrom(this.api.call(update, { params: { id }, body, file }));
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
    const { noun, thisOne } = this.copy();
    if (!(await this.flow.confirmDelete(`Eliminar ${noun}`, `¿Estás seguro que deseas eliminar ${thisOne}?`))) {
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

  private isMine(authors: readonly AuthorRow[]): boolean {
    const user = this.user();
    return user !== null && hasMainAuthor(authors, user.id, this.authorCandidates());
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
