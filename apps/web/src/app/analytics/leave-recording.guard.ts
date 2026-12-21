import { Location } from "@angular/common";
import { inject } from "@angular/core";
import type { CanActivateFn } from "@angular/router";

import { AnalyticsService } from "./analytics.service";

/** Keeps sign-in and the dashboard out of the visit recordings a public page may have started. */
export const leaveRecordingGuard: CanActivateFn = (_route, state) =>
  !inject(AnalyticsService).leaveRecording(inject(Location).prepareExternalUrl(state.url));
