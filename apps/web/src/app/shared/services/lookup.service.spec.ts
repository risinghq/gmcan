import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { LookupService } from "./lookup.service";

describe("LookupService.load", () => {
  let http: HttpTestingController;
  let lookup: LookupService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRuntimeConfig(), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    lookup = TestBed.inject(LookupService);
  });

  afterEach(() => {
    http.verify();
  });

  it("exposes the lookups the API returns", async () => {
    const loaded = lookup.load();
    http
      .expectOne("https://api.example.test/api/lookup")
      .flush({ journals: [{ id: 7, name: "Neuron" }], locales: { supported: ["es", "en"], default: "es" } });
    await loaded;

    expect(lookup.journals()).toEqual([{ id: 7, name: "Neuron" }]);
  });

  it("leaves the lookups empty when the request fails", async () => {
    const loaded = lookup.load();
    http.expectOne("https://api.example.test/api/lookup").flush("down", { status: 503, statusText: "Unavailable" });
    await loaded;

    expect(lookup.journals()).toEqual([]);
  });

  it("leaves the lookups empty when no API URL is configured, as during the build", async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRuntimeConfig({ apiUrl: "" }), provideHttpClient()] });
    const unconfigured = TestBed.inject(LookupService);

    await expect(unconfigured.load()).resolves.toBeUndefined();
    expect(unconfigured.journals()).toEqual([]);
  });
});
