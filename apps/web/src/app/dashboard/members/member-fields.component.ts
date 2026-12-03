import { ChangeDetectionStrategy, Component, inject, input, output } from "@angular/core";
import { ReactiveFormsModule } from "@angular/forms";
import { MatOption, provideNativeDateAdapter } from "@angular/material/core";
import { MatDatepicker, MatDatepickerInput, MatDatepickerToggle } from "@angular/material/datepicker";
import { MatFormField, MatSuffix } from "@angular/material/form-field";
import { MatInput } from "@angular/material/input";
import { MatSelect } from "@angular/material/select";
import { ImageFieldComponent } from "@app/dashboard/components/image-field/image-field.component";
import { localeLabel } from "@app/dashboard/forms/locale-form";
import { LookupService } from "@app/shared/services/lookup.service";
import { LOCALES } from "@gmcan/contracts/locale";

import { BIO_MAX, type ProfileForm } from "./member-form";

/** Fields only an administrator sets are projected below the profile fields. */
@Component({
  selector: "app-member-fields",
  imports: [
    ReactiveFormsModule,
    ImageFieldComponent,
    MatFormField,
    MatSuffix,
    MatInput,
    MatDatepicker,
    MatDatepickerInput,
    MatDatepickerToggle,
    MatSelect,
    MatOption,
  ],
  providers: [provideNativeDateAdapter()],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "./member-fields.component.scss",
  templateUrl: "./member-fields.component.html",
})
export class MemberFieldsComponent {
  readonly form = input.required<ProfileForm>();
  readonly photoUrl = input<string | null>(null);
  readonly emailTaken = input(false);
  readonly photo = output<File>();

  readonly lookup = inject(LookupService);
  readonly locales = LOCALES;
  readonly label = localeLabel;
  readonly bioMax = BIO_MAX;
}
