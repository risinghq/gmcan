import { ChangeDetectionStrategy, Component } from "@angular/core";

import { LAB_MAPS_URL } from "./campus";
import { LiveCampusMapComponent } from "./live-campus-map.component";

/** A static image of the campus, replaced by the interactive map once the footer nears the viewport. */
@Component({
  selector: "app-campus-map",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LiveCampusMapComponent],
  templateUrl: "./campus-map.component.html",
  styleUrl: "./campus-map.component.scss",
})
export class CampusMapComponent {
  protected readonly googleMapsUrl = LAB_MAPS_URL;
}
