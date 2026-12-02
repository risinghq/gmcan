import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, signal } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { LookupService } from "@app/shared/services/lookup.service";
import { SessionService } from "@app/shared/services/session.service";
import { APPLICANT_PROFILES, type ContactRequest } from "@gmcan/contracts/public";

import { type ApplicationField, applicationForm, errorKind, toContactRequest } from "./application";

@Component({
  selector: "app-application-form",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    @let text = language().joinText;
    @let profile = text.profiles[form.controls.profile.value];
    <form [formGroup]="form" novalidate (ngSubmit)="submit()">
      <fieldset>
        <legend>{{ text.profile }}</legend>
        <div class="profiles">
          @for (code of profiles; track code) {
            <label class="profile">
              <span class="profile-title">
                <input type="radio" formControlName="profile" [value]="code" />
                {{ text.profiles[code].title }}
              </span>
              <span class="profile-description">{{ text.profiles[code].description }}</span>
            </label>
          }
        </div>
      </fieldset>

      <div class="fields">
        @let nameError = error("name");
        <div class="field wide">
          <label class="field-label" for="join-name">{{ text.name }}</label>
          <input
            class="field-control"
            id="join-name"
            formControlName="name"
            autocomplete="name"
            [attr.aria-invalid]="nameError ? true : null"
            [attr.aria-describedby]="nameError ? 'join-name-error' : null"
          />
          @if (nameError) {
            <p class="field-error" id="join-name-error">{{ nameError }}</p>
          }
        </div>

        @let emailError = error("email");
        <div class="field">
          <label class="field-label" for="join-email">{{ text.email }}</label>
          <input
            class="field-control"
            id="join-email"
            type="email"
            formControlName="email"
            autocomplete="email"
            [attr.aria-invalid]="emailError ? true : null"
            [attr.aria-describedby]="emailError ? 'join-email-error' : null"
          />
          @if (emailError) {
            <p class="field-error" id="join-email-error">{{ emailError }}</p>
          }
        </div>

        <div class="field">
          <label class="field-label" for="join-phone">
            {{ text.phone }} <span class="optional">{{ text.optional }}</span>
          </label>
          <input class="field-control" id="join-phone" type="tel" formControlName="phone" autocomplete="tel" />
        </div>

        @let affiliationError = error("affiliation");
        <div class="field">
          <label class="field-label" for="join-affiliation">{{ profile.affiliation }}</label>
          <input
            class="field-control"
            id="join-affiliation"
            formControlName="affiliation"
            autocomplete="organization"
            [attr.aria-invalid]="affiliationError ? true : null"
            [attr.aria-describedby]="affiliationError ? 'join-affiliation-error' : null"
          />
          @if (affiliationError) {
            <p class="field-error" id="join-affiliation-error">{{ affiliationError }}</p>
          }
        </div>

        <div class="field">
          <label class="field-label" for="join-researchLine">{{ text.researchLine }}</label>
          <select class="field-control" id="join-researchLine" formControlName="researchLine">
            <option value="">{{ text.undecided }}</option>
            @for (line of researchLines(); track line.id) {
              <option [value]="line.name">{{ line.name }}</option>
            }
          </select>
        </div>

        @let messageError = error("message");
        <div class="field wide">
          <label class="field-label" for="join-message">{{ text.message }}</label>
          <p class="field-hint" id="join-message-help">{{ profile.help }}</p>
          <textarea
            class="field-control"
            id="join-message"
            formControlName="message"
            rows="5"
            [attr.aria-invalid]="messageError ? true : null"
            [attr.aria-describedby]="messageError ? 'join-message-help join-message-error' : 'join-message-help'"
          ></textarea>
          @if (messageError) {
            <p class="field-error" id="join-message-error">{{ messageError }}</p>
          }
        </div>
      </div>

      <p class="notice">{{ text.notice }}</p>
      @if (failed()) {
        <p class="field-error" role="alert">{{ text.sendFailed }}</p>
      }
      <div>
        <button class="button button-primary" type="submit" [disabled]="sending()">{{ text.submit }}</button>
      </div>
    </form>
  `,
  styles: `
    form {
      display: flex;
      flex-direction: column;
      gap: 32px;
    }

    fieldset {
      margin: 0;
      padding: 0;
      border: 0;
    }

    legend {
      padding: 0;
      font-size: 18px;
      font-weight: 600;
      color: var(--ink);
    }

    .profiles {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
      gap: 16px;
      margin-top: 14px;
    }

    .profile {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 21px;
      border: 1px solid var(--field-border);
      border-radius: var(--radius);
      background: #ffffff;
      cursor: pointer;
      transition: border-color 150ms cubic-bezier(0.23, 1, 0.32, 1);

      &:hover {
        border-color: var(--green);
      }

      &:has(input:checked) {
        padding: 20px;
        border: 2px solid var(--green);
        background: #f3f8f3;
      }

      &:has(input:focus-visible) {
        outline: 2px solid var(--green);
        outline-offset: 2px;
      }
    }

    .profile-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 17px;
      font-weight: 600;
      color: var(--ink);
    }

    input[type="radio"] {
      width: 20px;
      height: 20px;
      margin: 0;
      accent-color: var(--green);

      &:focus-visible {
        outline: none;
      }
    }

    .profile-description {
      font-size: 15px;
      line-height: 1.5;
      color: var(--text-3);
    }

    .profile:has(input:checked) .profile-description {
      color: var(--text-2);
    }

    .fields {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
      gap: 20px 24px;
    }

    .wide {
      grid-column: 1 / -1;
    }

    .optional {
      margin-left: 4px;
      font-size: 14px;
      font-weight: 400;
      line-height: 0;
      color: var(--text-3);
    }

    .notice {
      max-width: 64ch;
      margin: 0;
      font-size: 14px;
      line-height: 1.5;
      color: var(--text-3);
    }

    .button {
      min-height: 48px;
      padding: 0 28px;
      font-size: 16px;
    }
  `,
})
export class ApplicationFormComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly sending = input(false);
  readonly failed = input(false);
  readonly apply = output<ContactRequest>();

  protected readonly language = inject(SessionService).language;
  private readonly lookup = inject(LookupService);
  protected readonly researchLines = computed(() => this.lookup.researchLines());
  protected readonly profiles = APPLICANT_PROFILES;
  protected readonly form = applicationForm(inject(FormBuilder));
  private readonly attempted = signal(false);

  protected error(field: ApplicationField): string | null {
    const kind = this.attempted() ? errorKind(this.form.controls[field].errors) : null;
    return kind && this.language().joinText[kind];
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
