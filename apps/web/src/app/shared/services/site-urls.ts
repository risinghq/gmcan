import { Injectable, inject } from "@angular/core";
import { RUNTIME_CONFIG } from "@app/runtime-config";

function trimTrailingSlash(value: string): string {
  return value.replace(/\/+$/, "");
}

/** The API's and the site's base URLs for this app instance. */
@Injectable({ providedIn: "root" })
export class SiteUrls {
  private readonly config = inject(RUNTIME_CONFIG);

  /** Throws while no API URL is set, as during the build's route extraction. */
  get api(): string {
    const url = trimTrailingSlash(this.config.apiUrl);
    if (!url) throw new Error("API URL not configured");
    return url;
  }

  get site(): string {
    return trimTrailingSlash(this.config.appUrl);
  }

  page(path: string): string {
    return `${this.site}/${path.replace(/^\/+/, "")}`;
  }
}
