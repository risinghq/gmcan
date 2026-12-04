import { ChangeDetectionStrategy, Component, inject, input, output } from "@angular/core";
import { type FieldTree, FormField } from "@angular/forms/signals";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { LookupService } from "@app/shared/services/lookup.service";
import { LOCALES } from "@gmcan/contracts/locale";

import { BIO_MAX, type ProfileFields } from "./member-form";

/** Fields only an administrator sets are projected below the profile fields. */
@Component({
  selector: "app-member-fields",
  imports: [FormField, ImageFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: "./member-fields.component.html",
})
export class MemberFieldsComponent {
  readonly form = input.required<FieldTree<ProfileFields>>();
  readonly photoUrl = input<string | null>(null);
  readonly emailTaken = input(false);
  readonly photo = output<File>();

  readonly lookup = inject(LookupService);
  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly bioMax = BIO_MAX;
}
