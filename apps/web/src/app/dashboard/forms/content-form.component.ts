import { ChangeDetectionStrategy, Component, computed, inject, input, output } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { BackLinkComponent } from "@app/shared/components/back-link.component";

@Component({
  selector: "app-content-form",
  imports: [BackLinkComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "./content-form.scss",
  templateUrl: "./content-form.component.html",
})
export class ContentFormComponent {
  private readonly router = inject(Router);

  /** A URL, so a list's filter in the query string survives the way back. */
  readonly backTo = input.required<string>();
  protected readonly backUrl = computed(() => this.router.parseUrl(this.backTo()));
  /** Null on a form with no required field. */
  readonly note = input<string | null>("Campos obligatorios");
  /** Why this member cannot change the record. When set, it replaces the note and the actions. */
  readonly readOnly = input<string | null>(null);
  readonly saveLabel = input.required<string>();
  readonly deleteLabel = input<string | null>(null);
  /** Why the record cannot be deleted. When set, the delete button is off and the reason shows beside it. */
  readonly deleteBlocked = input<string | null>(null);
  readonly canSave = input.required<boolean>();
  readonly busy = input(false);
  readonly save = output();
  readonly remove = output();
}
