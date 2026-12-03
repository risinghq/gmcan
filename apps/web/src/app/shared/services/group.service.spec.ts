import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { GroupService } from "./group.service";

describe("GroupService", () => {
  const groupUrl = "https://api.example.test/api/group";
  let http: HttpTestingController;
  let group: GroupService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRuntimeConfig(), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    group = TestBed.inject(GroupService);
  });

  afterEach(() => {
    http.verify();
  });

  it("serves every caller from one request", () => {
    const answers: unknown[] = [];
    group.getGroup().subscribe((value) => answers.push(value));
    group.getGroup().subscribe((value) => answers.push(value));

    http.expectOne(groupUrl).flush({ id: 1 });
    group.getGroup().subscribe((value) => answers.push(value));

    expect(answers).toEqual([{ id: 1 }, { id: 1 }, { id: 1 }]);
  });

  it("asks again after an admin edit", () => {
    group.getGroup().subscribe();
    http.expectOne(groupUrl).flush({ id: 1 });

    const text = { summary: "", facilities: "", publicationsSection: "", projectsSection: "" };
    group.updateGroup(1, { email: "", phone: "", translations: { es: text, en: text } }).subscribe();
    http.expectOne("https://api.example.test/admin/group/1").flush({ status: 200 });

    group.getGroup().subscribe();
    http.expectOne(groupUrl).flush({ id: 1 });
  });
});
