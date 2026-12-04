import { ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AvatarComponent } from "@app/shared/components/avatar.component";
import type { PublicationAuthor } from "@gmcan/contracts/public";

@Component({
  selector: "app-publication-authors",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AvatarComponent, RouterLink],
  templateUrl: "./publication-authors.component.html",
  styleUrl: "./publication-authors.component.scss",
})
export class PublicationAuthorsComponent {
  readonly authors = input.required<readonly PublicationAuthor[]>();
  readonly highlight = input<number>();

  /** A member's own page already shows who they are, so its list names co-authors without faces. */
  protected readonly faces = computed(() =>
    this.highlight() === undefined ? this.authors().filter((author) => author.kind === "registered") : [],
  );
}
