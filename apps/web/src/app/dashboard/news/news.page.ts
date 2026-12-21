import { Dialog } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { openPreview } from "@app/dashboard/components/preview/preview-frame.component";
import { RichTextEditorComponent } from "@app/dashboard/components/rich-text-editor/rich-text-editor.component";
import { confirmAction } from "@app/dashboard/forms/confirm-dialog.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import type { MemberOption } from "@app/dashboard/forms/named-option";
import { draft, type HasUnsavedChanges } from "@app/dashboard/forms/unsaved-changes";
import { ApiClient } from "@app/shared/services/api-client";
import { AuthService } from "@app/shared/services/auth.service";
import { LookupService } from "@app/shared/services/lookup.service";
import type { AdminNews } from "@gmcan/contracts/admin";
import { LOCALES, type Locale } from "@gmcan/contracts/locale";
import type { NewsStatusCode } from "@gmcan/contracts/public";
import { AdminNewsApi } from "@gmcan/contracts/routes";
import { firstValueFrom } from "rxjs";

import { ContentFormFlow } from "../forms/content-form-flow";
import { ContentFormComponent } from "../forms/content-form.component";
import { LIST } from "../paths";
import { draftReady, newsFields, newsRules, toArticleContent, toNewsWrite } from "./news-form";
import { NewsPreviewDialog } from "./news-preview.dialog";

const NEWS_LIST = LIST.news;

@Component({
  selector: "app-news-edit-page",
  imports: [FormRoot, FormField, ContentFormComponent, ImageFieldComponent, RichTextEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ["../forms/content-form.scss", "./news.page.scss"],
  templateUrl: "./news.page.html",
})
export default class NewsPage implements HasUnsavedChanges {
  protected readonly list = NEWS_LIST;
  readonly item = input<AdminNews | null>(null);
  readonly authors = input.required<MemberOption[]>();

  private readonly api = inject(ApiClient);
  private readonly auth = inject(AuthService);
  private readonly flow = inject(ContentFormFlow);
  private readonly dialog = inject(Dialog);
  private readonly lookup = inject(LookupService);

  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly kinds = computed(() => this.lookup.newsKinds());
  private readonly ownAuthorId = computed(() => {
    const id = this.auth.user()?.id;
    return this.authors().some((member) => member.id === id) ? String(id) : "";
  });
  readonly edit = draft(() => newsFields(this.item(), this.ownAuthorId()));
  readonly form = form(this.edit.value, newsRules);
  readonly draftReady = computed(() => draftReady(this.form));
  readonly image = signal<File | null>(null);
  readonly hasImage = computed(() => this.image() !== null || !!this.item()?.asset);
  readonly published = computed(() => this.item()?.statusCode === "published");
  readonly saving = signal(false);
  private imageUrl: string | null = null;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.revokeImageUrl());
  }

  isDirty(): boolean {
    return this.edit.changed() || this.image() !== null;
  }

  pick(file: File): void {
    this.revokeImageUrl();
    this.image.set(file);
  }

  preview(locale: Locale): void {
    const value = this.form().value();
    const file = this.image();
    if (file && !this.imageUrl) this.imageUrl = URL.createObjectURL(file);
    const data = toArticleContent(value, locale, {
      author: this.authors().find((member) => String(member.id) === value.authorId),
      kindName: this.kinds().find((kind) => kind.code === value.newsKindCode)?.name ?? "",
      asset: file ? this.imageUrl : (this.item()?.asset ?? null),
    });
    openPreview(this.dialog, NewsPreviewDialog, data);
  }

  async publish(): Promise<void> {
    const confirmed = await confirmAction(this.dialog, {
      title: this.published()
        ? "¿Estás seguro que deseas actualizar la noticia?"
        : "¿Estás seguro que deseas publicar la noticia?",
      text: "La información será pública para todo el mundo",
      confirm: "Sí, publicar",
      dismiss: "No, cancelar",
    });
    if (confirmed) await this.write("published", "Noticia publicada");
  }

  async saveDraft(): Promise<void> {
    if (this.published()) {
      const confirmed = await confirmAction(this.dialog, {
        title: "Dejar de publicar noticia",
        text: "¿Estás seguro de que deseas dejar de publicar esta noticia?",
        confirm: "Sí, dejar de publicar",
        dismiss: "No, cancelar",
      });
      if (!confirmed) return;
    }
    await this.write("draft", "Noticia guardada como borrador");
  }

  async remove(): Promise<void> {
    const id = this.item()?.id;
    if (id === undefined) return;
    if (!(await this.flow.confirmDelete("Eliminar noticia", "¿Estás seguro que deseas eliminar esta noticia?"))) return;
    await this.flow.run({
      busy: this.saving,
      work: async () => {
        await firstValueFrom(this.api.call(AdminNewsApi.endpoints.remove, { params: { id } }));
        this.settle();
      },
      success: "Noticia eliminada",
      failure: "No se pudo eliminar la noticia",
      returnTo: NEWS_LIST,
    });
  }

  private write(statusCode: NewsStatusCode, success: string): Promise<void> {
    return this.flow.run({
      busy: this.saving,
      work: async () => {
        const body = toNewsWrite(this.form().value(), statusCode);
        const image = this.image();
        const id = this.item()?.id;
        if (id === undefined) await firstValueFrom(this.api.call(AdminNewsApi.endpoints.create, { body, file: image }));
        else await firstValueFrom(this.api.call(AdminNewsApi.endpoints.update, { params: { id }, body, file: image }));
        this.settle();
      },
      success: success,
      failure: "No se pudo guardar la noticia",
      returnTo: NEWS_LIST,
    });
  }

  private settle(): void {
    this.edit.commit();
    this.form().reset();
    this.image.set(null);
  }

  private revokeImageUrl(): void {
    if (this.imageUrl) URL.revokeObjectURL(this.imageUrl);
    this.imageUrl = null;
  }
}
