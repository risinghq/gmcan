import { provideHttpClient } from "@angular/common/http";
import { HttpTestingController, provideHttpClientTesting } from "@angular/common/http/testing";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import { ContentFormFlow } from "@app/dashboard/forms/content-form-flow";
import { Authenticator } from "@app/shared/services/authenticator";
import { provideRuntimeConfig } from "@app/shared/testing/runtime-config";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PasskeysComponent } from "./passkeys.component";

const PASSKEYS = "https://api.example.test/admin/account/passkeys";
const LAPTOP = { id: "laptop", createdAt: "2026-11-02T15:00:00.000Z", lastUsedAt: "2026-12-01T15:00:00.000Z" };
const PHONE = { id: "phone", createdAt: "2026-12-03T15:00:00.000Z", lastUsedAt: null };

describe("PasskeysComponent", () => {
  let http: HttpTestingController;
  let fixture: ComponentFixture<PasskeysComponent>;
  let authenticator: { supported: () => boolean; create: ReturnType<typeof vi.fn> };
  let flow: { notify: ReturnType<typeof vi.fn>; confirmDelete: ReturnType<typeof vi.fn> };

  const page = () => fixture.nativeElement as HTMLElement;
  const rows = () => [...page().querySelectorAll("li")].map((row) => row.textContent?.replace(/\s+/g, " ").trim());
  const button = (label: string, within: ParentNode = page()) =>
    [...within.querySelectorAll<HTMLButtonElement>("button")].find((b) => b.textContent?.trim() === label);

  /** Not `whenStable`, which waits on the list resource while its request is open. */
  async function settle() {
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  }

  async function open(passkeys: object[]) {
    authenticator = { supported: () => true, create: vi.fn(async () => ({ id: "phone", type: "public-key" })) };
    flow = { notify: vi.fn(), confirmDelete: vi.fn(async () => true) };
    TestBed.configureTestingModule({
      providers: [
        provideRuntimeConfig(),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Authenticator, useValue: authenticator },
        { provide: ContentFormFlow, useValue: flow },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(PasskeysComponent);
    await settle();
    http.expectOne({ method: "GET", url: PASSKEYS }).flush(passkeys);
    await settle();
  }

  afterEach(() => http.verify());

  it("lists each passkey with when it was added and last used", async () => {
    await open([LAPTOP, PHONE]);

    expect(rows()).toEqual([
      "Agregada el 2 nov. 2026 Último uso: 1 dic. 2026 Quitar",
      "Agregada el 3 dic. 2026 Sin usar Quitar",
    ]);
  });

  it("adds a passkey from this device and shows it in the list", async () => {
    await open([]);
    expect(rows()).toEqual([]);

    button("Agregar passkey")?.click();
    await settle();
    http
      .expectOne({ method: "POST", url: `${PASSKEYS}/options` })
      .flush({ challengeId: "c-1", options: { challenge: "abc" } });
    await settle();

    expect(authenticator.create).toHaveBeenCalledWith({ challenge: "abc" });
    const add = http.expectOne({ method: "POST", url: PASSKEYS });
    expect(add.request.body).toEqual({ challengeId: "c-1", credential: { id: "phone", type: "public-key" } });
    add.flush({ ok: true });
    await settle();

    http.expectOne({ method: "GET", url: PASSKEYS }).flush([PHONE]);
    await settle();
    expect(rows()).toEqual(["Agregada el 3 dic. 2026 Sin usar Quitar"]);
    expect(flow.notify).toHaveBeenCalledWith("Passkey agregada");
  });

  it("says when this device already holds a passkey for the account", async () => {
    await open([PHONE]);
    authenticator.create.mockRejectedValueOnce(Object.assign(new Error("excluded"), { name: "InvalidStateError" }));

    button("Agregar passkey")?.click();
    await settle();
    http.expectOne({ method: "POST", url: `${PASSKEYS}/options` }).flush({ challengeId: "c-1", options: {} });
    await settle();

    http.expectNone({ method: "POST", url: PASSKEYS });
    expect(flow.notify).toHaveBeenCalledWith("Este dispositivo ya tiene una passkey para tu cuenta.");
  });

  it("removes the chosen passkey once the member confirms", async () => {
    await open([LAPTOP, PHONE]);

    button("Quitar", page().querySelectorAll("li")[1]!)?.click();
    await settle();
    http.expectOne({ method: "DELETE", url: `${PASSKEYS}/phone` }).flush({ ok: true });
    await settle();
    http.expectOne({ method: "GET", url: PASSKEYS }).flush([LAPTOP]);
    await settle();

    expect(rows()).toHaveLength(1);
    expect(flow.notify).toHaveBeenCalledWith("Passkey quitada");
  });

  it("keeps the passkey when the member backs out", async () => {
    await open([LAPTOP]);
    flow.confirmDelete.mockResolvedValueOnce(false);

    button("Quitar")?.click();
    await settle();

    http.expectNone({ method: "DELETE", url: `${PASSKEYS}/laptop` });
    expect(rows()).toHaveLength(1);
  });
});
