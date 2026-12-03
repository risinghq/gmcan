import { DIALOG_DATA } from "@angular/cdk/dialog";
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { PreviewFrameComponent } from "@app/dashboard/components/preview/preview-frame.component";
import AboutUsPage from "@app/public/about/about-us/about-us.page";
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
  imports: [PreviewFrameComponent, AboutUsPage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-preview-frame>
      <app-about-us-page [about]="view()" />
    </app-preview-frame>
  `,
})
export class AboutPreviewDialog {
  private readonly data = inject<AboutPreview>(DIALOG_DATA);
  private readonly email = toSignal(
    inject(GroupService)
      .getGroup()
      .pipe(map((group) => group.email)),
    { initialValue: "" },
  );

  protected readonly view = computed<AboutView>(() => ({
    ...this.data.about,
    photo: this.data.photo,
    email: this.email(),
  }));
}
