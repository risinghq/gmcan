import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";

/** The dashboard's page for an unknown address or a missing record. */
@Component({
  selector: "app-not-found",
  templateUrl: "./not-found.page.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  styleUrl: "./not-found.page.scss",
})
export default class NotFoundPage {}
