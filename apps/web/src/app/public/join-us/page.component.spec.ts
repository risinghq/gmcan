import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { LookupService } from "@app/shared/services/lookup.service";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { environment } from "../../../environments/environment";
import JoinPageComponent from "./page.component";

const clean = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, " ").trim();

describe("JoinPageComponent", () => {
  const original = environment.apiUrl;
  let harness: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    environment.apiUrl = "https://api.example.test";
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: "join-us", component: JoinPageComponent }]),
      ],
    });
    vi.spyOn(TestBed.inject(LookupService), "researchLines").mockReturnValue([
      { id: 1, name: "Nanomagnetismo" },
      { id: 2, name: "Nanosistemas hexagonales" },
    ]);
    http = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create("/join-us");
  });

  afterEach(() => {
    environment.apiUrl = original;
    http.verify();
  });

  const page = () => harness.routeNativeElement as HTMLElement;
  const control = (id: string) => page().querySelector<HTMLInputElement>(`#join-${id}`)!;
  const label = (id: string) => clean(page().querySelector(`label[for="join-${id}"]`));
  const errors = () => [...page().querySelectorAll(".field-error")].map(clean);
  const send = () => page().querySelector<HTMLButtonElement>('button[type="submit"]')!;

  function pick(title: string) {
    const card = [...page().querySelectorAll("label.profile")].find((item) => clean(item)?.startsWith(title));
    card!.querySelector<HTMLInputElement>("input")!.click();
    harness.detectChanges();
  }

  function type(id: string, value: string) {
    control(id).value = value;
    control(id).dispatchEvent(new Event(control(id).tagName === "SELECT" ? "change" : "input"));
    harness.detectChanges();
  }

  function fill() {
    type("name", "Ana Torres");
    type("email", "ana@example.test");
    type("affiliation", "UNMSM, Física");
    type("researchLine", "Nanomagnetismo");
    type("message", "Quiero hacer mi tesis sobre grafeno.");
  }

  async function submit() {
    send().click();
    harness.detectChanges();
    await harness.fixture.whenStable();
  }

  it("asks for the affiliation and message that fit the chosen profile", () => {
    expect(label("affiliation")).toBe("Universidad y carrera");

    pick("Empresa o institución");

    expect(label("affiliation")).toBe("Empresa o institución");
    expect(clean(page().querySelector("#join-message-help"))).toBe("Describe el servicio que necesitas y los plazos.");
  });

  it("names every missing answer and focuses the first one", async () => {
    type("email", "ana@");

    await submit();

    expect(errors()).toEqual([
      "Completa este campo.",
      "Escribe un correo válido, como nombre@dominio.com.",
      "Completa este campo.",
      "Completa este campo.",
    ]);
    expect(control("name").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(control("name"));
    http.expectNone("https://api.example.test/api/email/contact");
  });

  it("treats a blank answer as missing", async () => {
    fill();
    type("message", "   ");

    await submit();

    expect(errors()).toEqual(["Completa este campo."]);
    expect(document.activeElement).toBe(control("message"));
  });

  it("sends the application and confirms it in place of the form", async () => {
    pick("Investigador");
    fill();

    await submit();
    const request = http.expectOne("https://api.example.test/api/email/contact");
    expect(request.request.body).toEqual({
      profile: "researcher",
      name: "Ana Torres",
      email: "ana@example.test",
      phone: null,
      affiliation: "UNMSM, Física",
      researchLine: "Nanomagnetismo",
      message: "Quiero hacer mi tesis sobre grafeno.",
    });
    expect(send().disabled).toBe(true);

    request.flush({ ok: true });
    harness.detectChanges();

    expect(page().querySelector("form")).toBeNull();
    expect(clean(page().querySelector('[role="status"] h2'))).toBe("Solicitud enviada");
    expect(page().querySelector('[role="status"] a')?.getAttribute("href")).toBe("/");
  });

  it("sends an undecided line as none and keeps the answers when sending fails", async () => {
    fill();
    type("researchLine", "");
    type("phone", "999 888 777");

    await submit();
    const request = http.expectOne("https://api.example.test/api/email/contact");
    expect(request.request.body).toMatchObject({ phone: "999 888 777", researchLine: null });

    request.flush(null, { status: 503, statusText: "Unavailable" });
    harness.detectChanges();

    expect(clean(page().querySelector('[role="alert"]'))).toBe(
      "No pudimos enviar tu solicitud. Inténtalo de nuevo más tarde.",
    );
    expect(control("name").value).toBe("Ana Torres");
    expect(send().disabled).toBe(false);
  });
});
