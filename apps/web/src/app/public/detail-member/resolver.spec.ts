import { TestBed } from "@angular/core/testing";
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from "@angular/router";
import { toNavigationAppError } from "@app/shared/errors/app-error";
import { MemberService } from "@app/shared/services/member.service";
import { of } from "rxjs";
import { describe, expect, it, vi } from "vitest";

import { detailMemberResolver } from "./resolver";

function resolve(
  slug: string,
  getMemberProfile = vi.fn(() => of({ member: { id: 3 }, projects: [], publications: [] })),
) {
  TestBed.configureTestingModule({ providers: [{ provide: MemberService, useValue: { getMemberProfile } }] });
  const route = { params: { slug } } as unknown as ActivatedRouteSnapshot;
  const result = TestBed.runInInjectionContext(async () => detailMemberResolver(route, {} as RouterStateSnapshot));
  return { result, getMemberProfile };
}

describe("detailMemberResolver", () => {
  it.each(["Ana-Torres", "ana--torres", "-ana", "ana_torres", "3.5"])(
    "treats slug %s as not found without calling the API",
    async (slug) => {
      const { result, getMemberProfile } = resolve(slug);

      await expect(result).rejects.toSatisfy((error) => toNavigationAppError(error).code === "not_found");
      expect(getMemberProfile).not.toHaveBeenCalled();
    },
  );

  it("loads the profile for a slug", async () => {
    const { result, getMemberProfile } = resolve("ana-torres-2");

    await expect(result).resolves.toMatchObject({ member: { id: 3 } });
    expect(getMemberProfile).toHaveBeenCalledWith("ana-torres-2");
  });
});
