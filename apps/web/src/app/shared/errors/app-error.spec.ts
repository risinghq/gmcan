import { HttpErrorResponse } from "@angular/common/http";
import { describe, expect, it } from "vitest";

import { toNavigationAppError } from "./app-error";

function response(status: number, error: unknown) {
  return new HttpErrorResponse({ status, error });
}

describe("toNavigationAppError", () => {
  it("reads the code and message of an API error envelope", () => {
    const envelope = {
      ok: false,
      error: { code: "not_found", status: 404, message: "Member not found", traceId: "t" },
    };

    expect(toNavigationAppError(response(404, envelope))).toMatchObject({
      code: "not_found",
      message: "Member not found",
    });
  });

  it("treats a body that is not an envelope as an internal error", () => {
    const bodies = [
      "<html>Bad gateway</html>",
      { ok: false, error: { code: "teapot", status: 418, message: "no" } },
      { ok: false, error: { code: "not_found", status: 404 } },
    ];

    for (const body of bodies) expect(toNavigationAppError(response(502, body)).code).toBe("internal_error");
  });
});
