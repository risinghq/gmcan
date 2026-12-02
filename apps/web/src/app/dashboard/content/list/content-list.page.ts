import { Component, OnInit, ChangeDetectionStrategy } from "@angular/core";
import { MatTab, MatTabGroup } from "@angular/material/tabs";
import { RouterLink } from "@angular/router";

import { ABOUT_FORM, GROUP_FORM } from "../../paths";
import { ContentTableComponent } from "./content-table.component";
import { ContenidosState } from "./state";

@Component({
  selector: "app-content-list",
  templateUrl: "./content-list.page.html",
  styleUrl: "./content-list.page.scss",
  providers: [ContenidosState],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [MatTabGroup, MatTab, RouterLink, ContentTableComponent],
})
export default class ContentListPage implements OnInit {
  protected readonly groupForm = GROUP_FORM;
  protected readonly aboutForm = ABOUT_FORM;

  constructor(readonly state: ContenidosState) {}

  ngOnInit(): void {
    this.state.init();
  }
}
