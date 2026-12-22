import { Component } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouteDataError } from "@app/shared/errors/app-error";
import { LookupService } from "@app/shared/services/lookup.service";
import { answer, provideFakeApi } from "@app/shared/testing/fake-api";
import { ToastService } from "@app/shared/toast/toast.service";
import type { AdminJournal } from "@gmcan/contracts/admin";
import type { LookupData } from "@gmcan/contracts/public";
import { AdminJournalsApi, PublicLookupApi } from "@gmcan/contracts/routes";
import { describe, expect, it, vi } from "vitest";

import JournalPage from "./journal.page";

@Component({ template: "" })
class ListStubComponent {}

function render(item: AdminJournal | null) {
  const journals = [{ id: 1, name: "Neuron" }];
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: "**", component: ListStubComponent }]),
      provideFakeApi(
        answer(AdminJournalsApi.endpoints.create, ({ body }) => {
          if (journals.some(({ name }) => name === body.name))
            throw new RouteDataError({ code: "conflict", message: "taken" });
          journals.push({ id: 2, name: body.name });
          return { id: 2 };
        }),
        answer(PublicLookupApi.endpoints.get, () => ({ journals: [...journals] }) as LookupData),
      ),
    ],
  });
  const show = vi.spyOn(TestBed.inject(ToastService), "show");
  const fixture = TestBed.createComponent(JournalPage);
  fixture.componentRef.setInput("item", item);
  fixture.detectChanges();
  const page = fixture.nativeElement as HTMLElement;
  const button = (name: string) =>
    [...page.querySelectorAll("button")].find((each) => each.textContent?.trim() === name)!;
  const type = async (value: string) => {
    const input = page.querySelector("input")!;
    input.value = value;
    input.dispatchEvent(new Event("input"));
    await fixture.whenStable();
  };
  const click = async (name: string) => {
    button(name).click();
    await fixture.whenStable();
  };
  return { button, type, click, show, page };
}

describe("JournalPage", () => {
  it("offers a new journal to the other forms once it is saved", async () => {
    const { type, click } = render(null);

    await type("Physical Review B");
    await click("Guardar revista");

    await vi.waitFor(() =>
      expect(
        TestBed.inject(LookupService)
          .journals()
          .map(({ name }) => name),
      ).toEqual(["Neuron", "Physical Review B"]),
    );
  });

  it("says that a repeated name is taken", async () => {
    const { type, click, show } = render(null);

    await type("Neuron");
    await click("Guardar revista");

    expect(show).toHaveBeenCalledWith("Ya existe otro registro con los mismos datos");
  });

  it("saves only a changed name", async () => {
    const { button, type } = render({ id: 1, name: "Neuron", inUse: false });
    expect(button("Actualizar revista").disabled).toBe(true);

    await type("Neuron 2");
    expect(button("Actualizar revista").disabled).toBe(false);

    await type("");
    expect(button("Actualizar revista").disabled).toBe(true);
  });

  it("explains why a journal with articles cannot be deleted", () => {
    const { button, page } = render({ id: 1, name: "Neuron", inUse: true });

    expect(button("Eliminar revista").disabled).toBe(true);
    expect(page.textContent).toContain("Hay artículos publicados en esta revista.");
  });
});
