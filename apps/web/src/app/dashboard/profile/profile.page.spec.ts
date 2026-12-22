import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from "@angular/router";
import { ContentFormFlow } from "@app/dashboard/forms/content-form-flow";
import { canDeactivateGuard } from "@app/dashboard/guards/deactivate.guard";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { AdminMember } from "@gmcan/contracts/admin";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProfilePage from "./profile.page";

const ADMIN = {
  id: 1,
  dni: "seed-1",
  email: "admin@unmsm.edu.pe",
  firstName: "Admin",
  lastName: "Dev",
  maternalName: null,
  birthDate: null,
  prefixCode: null,
  genderCode: null,
  isActive: 1,
  roleCode: "administrator",
  memberTypeCode: "researcher",
  photoUrl: null,
  translations: { es: { bio: "Miembro" }, en: { bio: "Member" } },
} as AdminMember;

describe("ProfilePage unsaved changes", () => {
  let fixture: ComponentFixture<ProfilePage>;

  const input = (id: string) => (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(`#${id}`)!;
  const leaves = () =>
    TestBed.runInInjectionContext(() =>
      canDeactivateGuard(
        fixture.componentInstance,
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot,
        {} as RouterStateSnapshot,
      ),
    );

  function type(id: string, value: string) {
    input(id).value = value;
    input(id).dispatchEvent(new Event("input"));
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRuntimeConfig(), provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(ProfilePage);
    fixture.componentRef.setInput("item", ADMIN);
    fixture.detectChanges();
  });

  it("leaves without asking after the browser validates the empty birth date", () => {
    const validated = new Event("animationstart");
    Object.defineProperty(validated, "animationName", { value: "ng-valid" });
    input("member-birth-date").dispatchEvent(validated);
    fixture.detectChanges();

    expect(leaves()).toBe(true);
  });

  it("asks before leaving an edited name, and not once the edit is undone", () => {
    type("member-first-name", "Ada");
    expect(leaves()).not.toBe(true);

    type("member-first-name", "Admin");
    expect(leaves()).toBe(true);
  });
});

const PASSWORD_URL = "https://api.example.test/admin/account/password";

describe("ProfilePage password change", () => {
  let fixture: ComponentFixture<ProfilePage>;
  let http: HttpTestingController;
  let flow: { notify: ReturnType<typeof vi.fn> };

  const page = () => fixture.nativeElement as HTMLElement;
  const input = (id: string) => page().querySelector<HTMLInputElement>(`#${id}`)!;
  const submit = () =>
    [...page().querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.textContent?.trim() === "Actualizar contraseña",
    )!;
  const currentError = () => page().querySelector("#profile-current-error")?.textContent?.trim();

  function type(id: string, value: string) {
    input(id).value = value;
    input(id).dispatchEvent(new Event("input"));
    fixture.detectChanges();
  }

  function fill(current: string) {
    type("profile-current-password", current);
    type("profile-password", "a brand new password");
    type("profile-confirm-password", "a brand new password");
  }

  async function settle() {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  beforeEach(() => {
    flow = { notify: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ContentFormFlow, useValue: flow },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ProfilePage);
    fixture.componentRef.setInput("item", ADMIN);
    fixture.detectChanges();
  });

  it("cannot be submitted without the current password", () => {
    type("profile-password", "a brand new password");
    type("profile-confirm-password", "a brand new password");

    expect(submit().disabled).toBe(true);
  });

  it("sends the current password with the new one and clears the form", async () => {
    fill("the old password");
    submit().click();

    const req = http.expectOne({ method: "PUT", url: PASSWORD_URL });
    expect(req.request.body).toEqual({ currentPassword: "the old password", password: "a brand new password" });
    req.flush({ ok: true });
    await settle();

    expect(flow.notify).toHaveBeenCalledWith("Contraseña actualizada");
    expect(input("profile-current-password").value).toBe("");
  });

  it("marks a wrong current password on its field until the member edits it", async () => {
    fill("a guess");
    submit().click();

    http.expectOne({ method: "PUT", url: PASSWORD_URL }).flush(
      {
        ok: false,
        error: {
          code: "invalid_request",
          status: 400,
          message: "The current password is wrong",
          details: [{ path: ["currentPassword"], message: "Wrong password" }],
        },
      },
      { status: 400, statusText: "Bad Request" },
    );
    await settle();

    expect(currentError()).toBe("La contraseña actual no es correcta.");
    expect(input("profile-current-password").getAttribute("aria-invalid")).toBe("true");
    expect(flow.notify).not.toHaveBeenCalled();

    type("profile-current-password", "a second guess");
    expect(currentError()).toBeUndefined();
  });
});
