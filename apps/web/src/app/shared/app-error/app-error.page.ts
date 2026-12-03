import { Component, RESPONSE_INIT, inject, ChangeDetectionStrategy } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-error-page",
  templateUrl: "./app-error.page.html",
  styleUrl: "../not-found/not-found.page.scss",
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
})
export default class AppErrorPage {
  private response = inject(RESPONSE_INIT, { optional: true });

  constructor() {
    if (this.response) this.response.status = 500;
  }
}
