import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { Component } from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from "@angular/router";
import { Authenticator } from "@app/shared/services/authenticator";
import { GroupService } from "@app/shared/services/group.service";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { of } from "rxjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import LoginPage from "./login.page";

const LOGIN = "https://api.example.test/admin/auth/login";
const REQUEST_RESET = "https://api.example.test/api/email/password-reset/request";
const PASSKEY_OPTIONS = "https://api.example.test/admin/auth/passkey/options";
const PASSKEY_LOGIN = "https://api.example.test/admin/auth/passkey";

@Component({ template: "" })
class Stub {}

function refusal(status: 401, code: "unauthorized") {
  return { body: { ok: false, error: { code, status, message: "Invalid credentials" } }, status };
}

describe("LoginPage", () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<LoginPage>;
  let authenticator: { supported: () => boolean; get: ReturnType<typeof vi.fn> };

  const page = () => fixture.nativeElement as HTMLElement;
  const heading = () => page().querySelector("h1")?.textContent?.trim();
  const input = (id: string) => page().querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === label);
  const errorFor = (id: string) => {
    const describedBy = input(id).getAttribute("aria-describedby");
    return describedBy ? (page().querySelector(`#${describedBy}`)?.textContent?.trim() ?? null) : null;
  };

  async function open(query: Record<string, string> = {}, passkeys = true) {
    authenticator = { supported: () => passkeys, get: vi.fn(async () => ({ id: "cred-1", type: "public-key" })) };
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: "dashboard", component: Stub }]),
        { provide: Authenticator, useValue: authenticator },
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(query) } } },
        { provide: GroupService, useValue: { getGroup: () => of({ email: "grupo@example.test" }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(LoginPage);
    document.body.appendChild(page());
    await fixture.whenStable();
  }

  async function type(id: string, value: string) {
    input(id).value = value;
    input(id).dispatchEvent(new Event("input"));
    await fixture.whenStable();
  }

  async function click(label: string) {
    button(label)?.click();
    await fixture.whenStable();
  }

  async function settle() {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  }

  const alert = () => page().querySelector('[role="alert"]')?.textContent?.trim();

  async function startPasskey() {
    await click("Ingresar con passkey");
    http.expectOne(PASSKEY_OPTIONS).flush({ challengeId: "c-1", options: { challenge: "abc" } });
    await settle();
  }

  afterEach(() => {
    page().remove();
    http.verify();
  });

  it("opens on the sign-in form with a link back to the site", async () => {
    await open();

    expect(heading()).toBe("Acceso miembros");
    expect(page().querySelector("a[app-back-link]")?.getAttribute("href")).toBe("/");
    expect(input("sign-in-password").type).toBe("password");
  });

  it("opens on the reset form when a reset link sends the member back", async () => {
    await open({ recover: "1" });

    expect(heading()).toBe("Restablecer contraseña");
    expect(page().querySelector("#sign-in-password")).toBeNull();
  });

  it("names the missing fields and focuses the first one instead of posting", async () => {
    await open();

    await click("Ingresar");

    http.expectNone(LOGIN);
    expect(errorFor("sign-in-email")).toBe("Completa este campo.");
    expect(errorFor("sign-in-password")).toBe("Completa este campo.");
    expect(document.activeElement?.id).toBe("sign-in-email");
  });

  it("shows and hides the password", async () => {
    await open();

    await click("Mostrar");
    expect(input("sign-in-password").type).toBe("text");

    await click("Ocultar");
    expect(input("sign-in-password").type).toBe("password");
  });

  it("posts the credentials and reports a rejected sign-in", async () => {
    await open();
    await type("sign-in-email", "ana@example.test");
    await type("sign-in-password", "secret");

    await click("Ingresar");
    const login = http.expectOne(LOGIN);
    expect(login.request.body).toEqual({ email: "ana@example.test", password: "secret" });
    expect(button("Ingresar")?.disabled).toBe(true);

    login.flush({ error: "invalid" }, { status: 401, statusText: "Unauthorized" });
    await fixture.whenStable();

    expect(page().querySelector('[role="alert"]')?.textContent?.trim()).toBe("El correo o la contraseña no coinciden.");
    expect(button("Ingresar")?.disabled).toBe(false);
  });

  it("asks a visitor who tried too often to wait instead of blaming the password", async () => {
    await open();
    await type("sign-in-email", "ana@example.test");
    await type("sign-in-password", "secret");
    await click("Ingresar");

    const error = { code: "rate_limited", status: 429, message: "Too many requests", traceId: "t" };
    http.expectOne(LOGIN).flush({ ok: false, error }, { status: 429, statusText: "Too Many Requests" });
    await fixture.whenStable();

    expect(page().querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      "Demasiados intentos. Espera un minuto e inténtalo de nuevo.",
    );
  });

  it("carries the typed email to the reset form and confirms where the link went", async () => {
    await open();
    await type("sign-in-email", "ana@example.test");

    await click("¿Olvidaste tu contraseña?");
    expect(heading()).toBe("Restablecer contraseña");
    expect(document.activeElement?.tagName).toBe("H1");
    expect(input("reset-email").value).toBe("ana@example.test");

    await click("Enviar enlace");
    const request = http.expectOne(REQUEST_RESET);
    expect(request.request.body).toEqual({ email: "ana@example.test" });
    request.flush({ status: 200 });
    await fixture.whenStable();

    expect(heading()).toBe("Revisa tu correo");
    expect(page().querySelector('[role="status"] strong')?.textContent).toBe("ana@example.test");
    expect(page().querySelector('a[href="mailto:grupo@example.test"]')).not.toBeNull();

    await click("Volver a ingresar");
    expect(heading()).toBe("Acceso miembros");
  });

  it("keeps the reset form and reports a failed send", async () => {
    await open({ recover: "1" });
    await type("reset-email", "ana@example.test");

    await click("Enviar enlace");
    http.expectOne(REQUEST_RESET).flush({}, { status: 500, statusText: "Server Error" });
    await fixture.whenStable();

    expect(heading()).toBe("Restablecer contraseña");
    expect(page().querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      "No pudimos enviar el enlace. Inténtalo de nuevo más tarde.",
    );
  });

  it("signs in with a passkey and opens the dashboard", async () => {
    await open();

    await startPasskey();
    expect(authenticator.get).toHaveBeenCalledWith({ challenge: "abc" });
    const login = http.expectOne(PASSKEY_LOGIN);
    expect(login.request.body).toEqual({ challengeId: "c-1", credential: { id: "cred-1", type: "public-key" } });

    login.flush({ user: { id: 1, email: "ana@example.test", capabilities: [] } });
    await settle();
    expect(TestBed.inject(Router).url).toBe("/dashboard");
  });

  it("tells the member a cancelled passkey prompt did not sign in", async () => {
    await open();
    authenticator.get.mockRejectedValueOnce(Object.assign(new Error("cancelled"), { name: "NotAllowedError" }));

    await startPasskey();
    http.expectNone(PASSKEY_LOGIN);
    expect(alert()).toBe("Cancelaste o se acabó el tiempo. Inténtalo de nuevo.");
    expect(button("Ingresar con passkey")?.disabled).toBe(false);
  });

  it("reports a passkey that belongs to no active account", async () => {
    await open();

    await startPasskey();
    const { body, status } = refusal(401, "unauthorized");
    http.expectOne(PASSKEY_LOGIN).flush(body, { status, statusText: "Unauthorized" });
    await settle();

    expect(alert()).toBe("Esa passkey no corresponde a una cuenta activa.");
    expect(TestBed.inject(Router).url).toBe("/");
  });

  it("offers no passkey button where the browser has no passkeys", async () => {
    await open({}, false);

    expect(button("Ingresar con passkey")).toBeUndefined();
  });
});
