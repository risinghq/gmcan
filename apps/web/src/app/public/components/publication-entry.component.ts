import { NgTemplateOutlet } from "@angular/common";
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from "@angular/core";
import { PublicationAuthorsComponent } from "@app/public/components/publication-authors.component";
import { type PublicationDisplay, publicationLink } from "@app/public/components/publication-display";
import type { PublicationAuthor, PublicPublication } from "@gmcan/contracts/public";

export type ListedPublication = PublicationDisplay<
  Omit<PublicPublication, "createdAt" | "updatedAt"> & { authors?: PublicationAuthor[] }
>;

@Component({
  selector: "app-publication-entry",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, PublicationAuthorsComponent],
  templateUrl: "./publication-entry.component.html",
  styleUrl: "./publication-entry.component.scss",
})
export class PublicationEntryComponent {
  readonly publication = input.required<ListedPublication>();
  readonly level = input<2 | 3>(2);
  readonly withKind = input(false, { transform: booleanAttribute });
  readonly highlight = input<number>();

  protected readonly pdf = computed(() => {
    const pub = this.publication();
    return pub.kindCode === "conference_paper" ? null : (pub.asset?.inline ?? null);
  });
  protected readonly href = computed(() => {
    return publicationLink(this.publication()) ?? this.pdf();
  });
}
