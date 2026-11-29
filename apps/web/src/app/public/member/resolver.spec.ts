import { TestBed } from "@angular/core/testing";
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from "@angular/router";
import { toNavigationAppError } from "@app/shared/errors/app-error";
import { describe, expect, it, vi } from "vitest";

import { MemberProfileDataService } from "./data";
import { memberProfileResolver } from "./resolver";

function resolve(slug: string) {
  const load = vi.fn(async () => ({ member: { id: 3 } }));
  TestBed.configureTestingModule({ providers: [{ provide: MemberProfileDataService, useValue: { load } }] });
  const route = { params: { slug } } as unknown as ActivatedRouteSnapshot;
  const result = TestBed.runInInjectionContext(async () => memberProfileResolver(route, {} as RouterStateSnapshot));
  return { result, load };
}

describe("memberProfileResolver", () => {
  it.each(["Ana-Torres", "ana--torres", "-ana", "ana_torres", "3.5"])(
    "treats slug %s as not found without calling the API",
    async (slug) => {
      const { result, load } = resolve(slug);

      await expect(result).rejects.toSatisfy((error) => toNavigationAppError(error).code === "not_found");
      expect(load).not.toHaveBeenCalled();
    },
  );

  it("loads the profile for a slug", async () => {
    const { result, load } = resolve("ana-torres-2");

    await expect(result).resolves.toMatchObject({ member: { id: 3 } });
    expect(load).toHaveBeenCalledWith("ana-torres-2");
  });
});
