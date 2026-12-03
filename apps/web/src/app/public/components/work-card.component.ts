import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { RouterLink } from "@angular/router";

export type WorkLink = { kind: "route"; path: string } | { kind: "external"; url: string };

export type WorkCard = {
  key: string;
  kind: string;
  date: string;
  title: string;
  source: string | null;
  people: string;
  tag: string | null;
  reference: string | null;
  link: WorkLink;
};

/** A project or publication summary whose whole surface opens `link`. */
@Component({
  selector: "app-work-card",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  host: { class: "surface-card" },
  templateUrl: "./work-card.component.html",
  styleUrl: "./work-card.component.scss",
})
export class WorkCardComponent {
  readonly card = input.required<WorkCard>();
}
