import { ChangeDetectionStrategy, Component, type OnInit, computed, inject, input, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ReactiveFormsModule } from "@angular/forms";
import { MatAutocomplete, MatAutocompleteTrigger } from "@angular/material/autocomplete";
import { MatOption, provideNativeDateAdapter } from "@angular/material/core";
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from "@angular/material/datepicker";
import { MatFormField, MatSuffix } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { MatSelect } from "@angular/material/select";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { NamedOption } from "@app/dashboard/forms/named-option";
import type { HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { AvatarComponent } from "@app/shared/components/avatar.component";
import { IconComponent } from "@app/shared/components/icon/icon.component";
import { ApiClient } from "@app/shared/services/api-client";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminPublication, AuthorCandidate } from "@gmcan/contracts/admin";
import { LOCALES } from "@gmcan/contracts/locale";
import type { PublicEvent } from "@gmcan/contracts/public";
import type { PublicationKindCode } from "@gmcan/contracts/public";
import { AdminPublicationsApi } from "@gmcan/contracts/routes";
import { firstValueFrom, map } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import {
  type AuthorRow,
  authorRow,
  loadPublication,
  publicationForm,
  requireSubtype,
  toPublicationWrite,
} from "./publication-form";

interface KindCopy {
  noun: string;
}

const KINDS: Record<PublicationKindCode, KindCopy> = {
  journal_article: { noun: "artículo" },
  thesis: { noun: "tesis" },
  conference_paper: { noun: "resumen" },
};

const MAX_CANDIDATES = 20;

@Component({
  selector: "app-publication-page",
  imports: [
    AvatarComponent,
    ReactiveFormsModule,
    ContentFormComponent,
    MatAutocomplete,
    MatAutocompleteTrigger,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatFormField,
    IconComponent,
    MatInput,
    MatOption,
    MatSelect,
    MatSuffix,
  ],
  providers: [provideNativeDateAdapter()],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./publication.page.scss"],
  templateUrl: "./publication.page.html",
})
export default class PublicationPage implements OnInit, HasUnsavedChanges {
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
  readonly form = publicationForm();
  readonly valid = toSignal(this.form.statusChanges.pipe(map((status) => status === "VALID")), {
    initialValue: false,
  });
  readonly copy = computed(() => KINDS[this.kind()]);
  readonly saving = signal(false);
  readonly file = signal<File | null>(null);

  ngOnInit(): void {
    requireSubtype(this.form, this.kind());
    const item = this.item();
    if (item) loadPublication(this.form, item, this.authorCandidates());
    this.form.updateValueAndValidity();
  }

  isDirty(): boolean {
    return this.form.dirty || this.file() !== null;
  }

  matching(name: string): AuthorCandidate[] {
    const query = name.trim().toLowerCase();
    return this.authorCandidates()
      .filter((candidate) => candidate.name.toLowerCase().includes(query))
      .slice(0, MAX_CANDIDATES);
  }

  link(row: AuthorRow, candidate: AuthorCandidate): void {
    row.controls.memberId.setValue(candidate.kind === "registered" ? candidate.memberId : null);
  }

  unlink(row: AuthorRow): void {
    row.controls.memberId.setValue(null);
  }

  addAuthor(): void {
    this.form.controls.authors.push(authorRow());
    this.form.markAsDirty();
  }

  removeAuthor(index: number): void {
    this.form.controls.authors.removeAt(index);
    this.form.markAsDirty();
  }

  moveUp(index: number): void {
    const authors = this.form.controls.authors;
    const row = authors.at(index);
    authors.removeAt(index, { emitEvent: false });
    authors.insert(index - 1, row);
    this.form.markAsDirty();
  }

  pick(event: Event): void {
    this.file.set((event.target as HTMLInputElement).files?.[0] ?? null);
  }

  save(): Promise<void> {
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const body = toPublicationWrite(this.form.getRawValue(), this.kind(), this.authorCandidates());
        const file = this.file();
        const id = this.item()?.id;
        if (id === undefined)
          await firstValueFrom(this.api.call(AdminPublicationsApi.endpoints.create, { body, file }));
        else await firstValueFrom(this.api.call(AdminPublicationsApi.endpoints.update, { params: { id }, body, file }));
        this.form.markAsPristine();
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
        this.form.markAsPristine();
      },
      success: "Publicación eliminada",
      failure: "No se pudo eliminar la publicación",
      returnTo: this.list(),
    });
  }
}
