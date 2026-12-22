import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from "@angular/core";
import { form, FormField, FormRoot } from "@angular/forms/signals";
import { fieldProblem, focusFirstProblem } from "@app/shared/form-rules";
import { LookupService } from "@app/shared/services/lookup.service";
import { APPLICANT_PROFILES } from "@gmcan/contracts/codes";
import type { ContactRequest } from "@gmcan/contracts/public";

import { applicationRules, blankApplication, toContactRequest } from "./application";
import { PROFILE_TEXT } from "./profiles";

@Component({
  selector: "app-application-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormField, FormRoot],
  templateUrl: "./application-form.component.html",
  styleUrl: "./application-form.component.scss",
})
export class ApplicationFormComponent {
  readonly sending = input(false);
  readonly failed = input(false);
  readonly apply = output<ContactRequest>();

  private readonly lookup = inject(LookupService);
  protected readonly researchLines = computed(() => this.lookup.researchLines());
  protected readonly profiles = APPLICANT_PROFILES;
  protected readonly profileText = PROFILE_TEXT;
  protected readonly form = form(signal(blankApplication()), applicationRules, {
    submission: {
      action: async (application) => {
        if (!this.sending()) this.apply.emit(toContactRequest(application().value()));
      },
      onInvalid: focusFirstProblem,
    },
  });
  protected readonly error = fieldProblem;
}
