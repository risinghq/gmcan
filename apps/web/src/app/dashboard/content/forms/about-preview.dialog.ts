import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { MAT_DIALOG_DATA, MatDialogClose } from "@angular/material/dialog";
import AboutPageComponent from "@app/public/about/about-us/page.component";
import type { AboutView } from "@app/public/about/data";
import { GroupService } from "@app/shared/services/group.service";
import type { AboutTranslation } from "@gmcan/contracts/admin";
import { map } from "rxjs";

export interface AboutPreview {
  about: AboutTranslation;
  photo: string | null;
}

@Component({
  selector: "app-about-preview-dialog",
  imports: [AboutPageComponent, MatDialogClose],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header>
      <span>Vista previa</span>
      <button type="button" class="button" [mat-dialog-close]="false">Cerrar</button>
    </header>
    <div class="preview">
      <app-about-page [about]="view()" />
    </div>
  `,
  styles: `
    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 12px 32px;
      border-bottom: 1px solid var(--rule);
      font-weight: 600;
      color: var(--ink);
    }

    .preview {
      max-height: 78vh;
      overflow-y: auto;
      padding: 32px;
    }
  `,
})
export class AboutPreviewDialog {
  private readonly data = inject<AboutPreview>(MAT_DIALOG_DATA);
  private readonly email = toSignal(
    inject(GroupService)
      .getGroup()
      .pipe(map((group) => group.email)),
    {
      initialValue: "",
    },
  );

  protected readonly view = computed<AboutView>(() => ({
    ...this.data.about,
    photo: this.data.photo,
    email: this.email(),
  }));
}
