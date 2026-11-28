import { ChangeDetectionStrategy, Component, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { BackLinkComponent } from "@app/shared/components/back-link.component";

@Component({
  selector: "app-content-form",
  imports: [BackLinkComponent, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: "./content-form.scss",
  template: `
    <div class="pad">
      <div class="add-box">
        <div class="form-head">
          <a app-back-link [routerLink]="backTo()">Volver</a>
          <div class="right obligatory-text"><span class="red-text">(*) </span>{{ note() }}</div>
        </div>
        <ng-content />
        <div class="flex-news">
          @if (deleteLabel(); as label) {
            <button type="button" class="button button-danger" [disabled]="busy()" (click)="remove.emit()">
              {{ label }}
            </button>
          }
          <div class="right flex-news">
            <ng-content select="[formAction]" />
            <button type="button" class="button" [disabled]="!canSave()" (click)="save.emit()">
              {{ saveLabel() }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ContentFormComponent {
  readonly backTo = input("/dashboard/contenidos");
  readonly note = input("Campos obligatorios");
  readonly saveLabel = input.required<string>();
  readonly deleteLabel = input<string | null>(null);
  readonly canSave = input.required<boolean>();
  readonly busy = input(false);
  readonly save = output();
  readonly remove = output();
}
