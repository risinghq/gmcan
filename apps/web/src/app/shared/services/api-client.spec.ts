import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { AdminJournalsApi, PublicNewsApi } from "@gmcan/contracts/routes";
import { afterEach, describe, expect, it } from "vitest";

import { environment } from "../../../environments/environment";
import { ApiClient } from "./api-client";

const original = environment.apiUrl;

function connect(apiUrl: string) {
  environment.apiUrl = apiUrl;
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  return { api: TestBed.inject(ApiClient), http: TestBed.inject(HttpTestingController) };
}

afterEach(() => {
  environment.apiUrl = original;
});

describe.each([
  ["without a trailing slash", "https://api.example.test"],
  ["with a trailing slash", "https://api.example.test/"],
])("ApiClient with API_URL %s", (_label, apiUrl) => {
  it("joins the API URL and the endpoint path with exactly one slash", () => {
    const { api, http } = connect(apiUrl);

    api.call(AdminJournalsApi.endpoints.list).subscribe();
    api.call(AdminJournalsApi.endpoints.remove, { params: { id: 4 } }).subscribe();

    http.expectOne({ method: "GET", url: "https://api.example.test/admin/ref/journal" });
    http.expectOne({ method: "DELETE", url: "https://api.example.test/admin/ref/journal/4" });
    http.verify();
  });
});

describe("ApiClient query", () => {
  it("sends the chosen filters and leaves unset ones out", () => {
    const { api, http } = connect("https://api.example.test");

    api.call(PublicNewsApi.endpoints.list, { query: { newsKindCode: undefined, page: 1 } }).subscribe();
    const unset = http.expectOne((req) => req.url === "https://api.example.test/api/news");
    expect(unset.request.params.has("newsKindCode")).toBe(false);
    expect(unset.request.params.get("page")).toBe("1");
    unset.flush({ items: [], total: 0, page: 1, pageSize: 10 });

    api.call(PublicNewsApi.endpoints.list, { query: { newsKindCode: "event" } }).subscribe();
    const chosen = http.expectOne((req) => req.url === "https://api.example.test/api/news");
    expect(chosen.request.params.get("newsKindCode")).toBe("event");
    chosen.flush({ items: [], total: 0, page: 1, pageSize: 10 });
    http.verify();
  });
});
