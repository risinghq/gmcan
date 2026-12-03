import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { fieldProblem } from "@app/shared/field-problem";
import { LookupService } from "@app/shared/services/lookup.service";
import { APPLICANT_PROFILES, type ContactRequest } from "@gmcan/contracts/public";

import { type ApplicationField, applicationForm, toContactRequest } from "./application";
import { PROFILE_TEXT } from "./profiles";

@Component({
  selector: "app-application-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  templateUrl: "./application-form.component.html",
  styleUrl: "./application-form.component.scss",
})
export class ApplicationFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly sending = input(false);
  readonly failed = input(false);
  readonly apply = output<ContactRequest>();

  private readonly lookup = inject(LookupService);
  protected readonly researchLines = computed(() => this.lookup.researchLines());
  protected readonly profiles = APPLICANT_PROFILES;
  protected readonly profileText = PROFILE_TEXT;
  protected readonly form = applicationForm(inject(FormBuilder));
  private readonly attempted = signal(false);

  protected error(field: ApplicationField): string | null {
    return this.attempted() ? fieldProblem(this.form.controls[field]) : null;
  }

  protected submit(): void {
    if (this.sending()) return;

    if (this.form.invalid) {
      this.attempted.set(true);
      const first = Object.entries(this.form.controls).find(([, control]) => control.invalid)?.[0];
      this.host.nativeElement.querySelector<HTMLElement>(`#join-${first}`)?.focus();
      return;
    }

    this.apply.emit(toContactRequest(this.form));
  }
}
