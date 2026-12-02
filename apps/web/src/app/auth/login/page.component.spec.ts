import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { ActivatedRoute, convertToParamMap, provideRouter } from "@angular/router";
import { GroupService } from "@app/shared/services/group.service";
import { of } from "rxjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { environment } from "../../../environments/environment";
import LoginPage from "./page.component";

const LOGIN = "https://api.example.test/admin/auth/login";
const REQUEST_RESET = "https://api.example.test/api/email/password-reset/request";

describe("LoginPage", () => {
  const original = environment.apiUrl;
  let http: HttpTestingController;
  let fixture: ComponentFixture<LoginPage>;

  const page = () => fixture.nativeElement as HTMLElement;
  const heading = () => page().querySelector("h1")?.textContent?.trim();
  const input = (id: string) => page().querySelector<HTMLInputElement>(`#${id}`) as HTMLInputElement;
  const button = (label: string) =>
    [...page().querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === label);
  const errorFor = (id: string) => {
    const describedBy = input(id).getAttribute("aria-describedby");
    return describedBy ? (page().querySelector(`#${describedBy}`)?.textContent?.trim() ?? null) : null;
  };

  async function open(query: Record<string, string> = {}) {
    TestBed.configureTestingModule({
      imports: [LoginPage],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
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

  beforeEach(() => {
    environment.apiUrl = "https://api.example.test";
  });

  afterEach(() => {
    environment.apiUrl = original;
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
});
