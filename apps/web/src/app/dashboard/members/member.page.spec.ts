import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { signal } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { ContentFormFlow } from "@app/dashboard/forms/content-form-flow";
import { AuthService } from "@app/shared/services/auth.service";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import type { AdminMember } from "@gmcan/contracts/admin";
import { beforeEach, describe, expect, it, vi } from "vitest";

import MemberPage from "./member.page";

const MEMBER = {
  id: 2,
  dni: "seed-2",
  email: "ada@unmsm.edu.pe",
  firstName: "Ada",
  lastName: "Rojas",
  maternalName: null,
  birthDate: null,
  prefixCode: null,
  genderCode: null,
  isActive: 1,
  roleCode: "researcher",
  memberTypeCode: "researcher",
  photoUrl: null,
  inUse: false,
  translations: { es: { bio: "Miembro" }, en: { bio: "Member" } },
} as AdminMember;

describe("MemberPage", () => {
  let fixture: ComponentFixture<MemberPage>;
  let http: HttpTestingController;
  let flow: { notify: ReturnType<typeof vi.fn> };

  const page = () => fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === label);
  const deleteButton = () => page().querySelector<HTMLButtonElement>(".button-danger")!;

  function open(item: AdminMember) {
    fixture.componentRef.setInput("item", item);
    fixture.detectChanges();
  }

  function type(id: string, value: string) {
    const input = page().querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event("input"));
    fixture.detectChanges();
  }

  beforeEach(() => {
    flow = { notify: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ContentFormFlow, useValue: flow },
        { provide: AuthService, useValue: { user: signal({ id: 1 }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(MemberPage);
  });

  it("deletes only a member that nothing uses, and says why when it cannot", () => {
    open(MEMBER);
    expect(deleteButton().disabled).toBe(false);

    open({ ...MEMBER, inUse: true });
    expect(deleteButton().disabled).toBe(true);
    expect(page().querySelector(`#${deleteButton().getAttribute("aria-describedby")}`)?.textContent).toContain(
      "márcalo como ex-miembro",
    );
  });

  it("sends the administrator to the profile page for their own password and keeps their account", () => {
    open({ ...MEMBER, id: 1 });

    expect(deleteButton().disabled).toBe(true);
    expect(page().querySelector("app-member-password")).toBeNull();
    expect(page().querySelector("a[href='/dashboard/profile']")).not.toBeNull();
  });

  it("sets the member's password and counts it as unsaved until then", async () => {
    open(MEMBER);
    type("member-new-password", "a brand new password");
    expect(button("Actualizar contraseña")!.disabled).toBe(true);
    expect(fixture.componentInstance.isDirty()).toBe(true);

    type("member-confirm-new-password", "a brand new password");
    button("Actualizar contraseña")!.click();
    const req = http.expectOne("https://api.example.test/admin/members/2/password");
    expect(req.request.body).toEqual({ password: "a brand new password" });
    req.flush({ ok: true });
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();

    expect(flow.notify).toHaveBeenCalledWith("Contraseña actualizada");
    expect(fixture.componentInstance.isDirty()).toBe(false);
  });
});
