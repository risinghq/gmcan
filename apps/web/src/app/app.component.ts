import { ChangeDetectionStrategy, Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { NavigationProgressComponent } from "@app/shared/components/navigation-progress/navigation-progress.component";

@Component({
  selector: "app-root",
  template: "<app-navigation-progress /><router-outlet />",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NavigationProgressComponent, RouterOutlet],
})
export default class AppComponent {}
