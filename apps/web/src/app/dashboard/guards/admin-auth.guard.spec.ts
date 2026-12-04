import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { describe, expect, it } from "vitest";

import { signedOutGuard } from "./admin-auth.guard";

const ME = "https://api.example.test/admin/account/me";

@Component({ template: "" })
class Stub {}

async function openLogin(session: "live" | "none") {
  TestBed.configureTestingModule({
    providers: [
      provideRuntimeConfig(),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([
        { path: "login", component: Stub, canActivate: [signedOutGuard] },
        { path: "dashboard", component: Stub },
      ]),
    ],
  });
  const router = TestBed.inject(Router);
  const http = TestBed.inject(HttpTestingController);

  const navigation = router.navigateByUrl("/login");
  await new Promise((resolve) => setTimeout(resolve));
  const me = http.expectOne(ME);
  if (session === "live") me.flush({ id: 1, email: "ana@example.test", capabilities: [] });
  else me.flush(null, { status: 401, statusText: "Unauthorized" });
  await navigation;

  http.verify();
  return router.url;
}

describe("login page guard", () => {
  it("sends a signed-in member to the dashboard", async () => {
    expect(await openLogin("live")).toBe("/dashboard");
  });

  it("shows the login page without a session", async () => {
    expect(await openLogin("none")).toBe("/login");
  });
});
