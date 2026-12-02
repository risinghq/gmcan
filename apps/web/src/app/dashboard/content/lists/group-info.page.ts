import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import { TabLinksComponent } from "@app/shared/components/tab-links.component";

import { SECTIONS, sectionTabs } from "../../lists/section-tabs";
import { ABOUT_FORM, GROUP_FORM, LIST } from "../../paths";

@Component({
  selector: "app-group-info",
  templateUrl: "./group-info.page.html",
  styleUrl: "./group-info.page.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TabLinksComponent],
})
export default class GroupInfoPage {
  protected readonly tabs = sectionTabs(SECTIONS.content, LIST.content);
  protected readonly groupForm = GROUP_FORM;
  protected readonly aboutForm = ABOUT_FORM;
}
