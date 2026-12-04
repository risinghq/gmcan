import { provideHttpClient } from "@angular/common/http";
import { provideHttpClientTesting } from "@angular/common/http/testing";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from "@angular/router";
import { canDeactivateGuard } from "@app/dashboard/guards/deactivate.guard";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { AdminMember } from "@gmcan/contracts/admin";
import { beforeEach, describe, expect, it } from "vitest";

import ProfilePage from "./profile.page";

const ADMIN = {
  id: 1,
  dni: "seed-1",
  email: "admin@gmcan.dev",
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
