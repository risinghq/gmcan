import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter } from "@angular/router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { environment } from "../../../environments/environment";
import ChangePasswordPage from "./page.component";

const VERIFY = "https://api.example.test/api/email/password-reset/verify";
const CONFIRM = "https://api.example.test/api/email/password-reset/confirm";

describe("ChangePasswordPage", () => {
  const original = environment.apiUrl;
  let http: HttpTestingController;
  let fixture: ComponentFixture<ChangePasswordPage>;

  const page = () => fixture.nativeElement as HTMLElement;
  const heading = () => page().querySelector("h1")?.textContent?.trim();
  const password = () => page().querySelector<HTMLInputElement>("#new-password");
  const submit = () => page().querySelector<HTMLButtonElement>("button[type=submit]");
  const cardLink = () => page().querySelector("main a.button")?.getAttribute("href");

  async function open(query: Record<string, string>) {
    TestBed.configureTestingModule({
      imports: [ChangePasswordPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ChangePasswordPage);
    document.body.appendChild(page());
    await fixture.whenStable();
  }

  async function openVerified() {
    await open({ token: "good" });
    http.expectOne(VERIFY).flush({ status: 200 });
    await fixture.whenStable();
  }

  async function typePassword(value: string) {
    const input = password() as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
  }

  async function save() {
    submit()?.click();
    await fixture.whenStable();
  }

  beforeEach(() => {
    environment.apiUrl = "https://api.example.test";
  });

  afterEach(() => {
    environment.apiUrl = original;
    page().remove();
    http.verify();
  });

  it("refuses a link with no token without asking the API and offers a new link", async () => {
    await open({});

    expect(heading()).toBe("El enlace no es válido");
    expect(page().querySelector('[role="alert"]')?.textContent).toContain("incompleto");
    expect(cardLink()).toBe("/login?recover=1");
    expect(password()).toBeNull();
  });

  it("offers a new link when the API rejects the token", async () => {
    await open({ token: "expired" });
    const verify = http.expectOne(VERIFY);
    expect(verify.request.body).toEqual({ token: "expired" });
    expect(page().querySelector('[role="status"]')?.textContent?.trim()).toBe("Verificando el enlace…");

    verify.flush({ error: "invalid token" }, { status: 400, statusText: "Bad Request" });
    await fixture.whenStable();

    expect(heading()).toBe("El enlace no es válido");
    expect(page().querySelector('[role="alert"]')?.textContent).toContain("expiró");
    expect(cardLink()).toBe("/login?recover=1");
  });

  it("names a short password and focuses it instead of saving", async () => {
    await openVerified();
    await typePassword("short");

    await save();

    http.expectNone(CONFIRM);
    expect(password()?.getAttribute("aria-invalid")).toBe("true");
    expect(page().querySelector("#new-password-hint")?.textContent?.trim()).toBe("Usa al menos 8 caracteres.");
    expect(document.activeElement?.id).toBe("new-password");
  });

  it("keeps the form and reports a failed save", async () => {
    await openVerified();
    await typePassword("new password 1");

    await save();
    expect(submit()?.disabled).toBe(true);
    http.expectOne(CONFIRM).flush({}, { status: 500, statusText: "Server Error" });
    await fixture.whenStable();

    expect(page().querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      "No pudimos guardar la contraseña. Inténtalo de nuevo.",
    );
    expect(submit()?.disabled).toBe(false);
  });

  it("sends the new password with the token and points to sign-in", async () => {
    await openVerified();
    expect(heading()).toBe("Restablecer contraseña");
    await typePassword("new password 1");

    await save();
    const confirm = http.expectOne(CONFIRM);
    expect(confirm.request.body).toEqual({ token: "good", newPassword: "new password 1" });
    confirm.flush({ status: 200 });
    await fixture.whenStable();

    expect(heading()).toBe("Contraseña guardada");
    expect(cardLink()).toBe("/login");
    expect(password()).toBeNull();
  });
});
