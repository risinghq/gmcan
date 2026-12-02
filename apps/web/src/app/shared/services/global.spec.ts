import { afterEach, describe, expect, it } from "vitest";

import { environment } from "../../../environments/environment";
import { GLOBAL } from "./global";

const formats = [
  ["without a trailing slash", "https://api.example.test"],
  ["with a trailing slash", "https://api.example.test/"],
] as const;

describe.each(formats)("API_URL %s", (_label, apiUrl) => {
  const original = environment.apiUrl;

  afterEach(() => {
    environment.apiUrl = original;
  });

  it("tells public API URLs from admin ones", () => {
    environment.apiUrl = apiUrl;
    expect(GLOBAL.isPublicApiRequest("https://api.example.test/api/news")).toBe(true);
    expect(GLOBAL.isPublicApiRequest("https://api.example.test/admin/ref/journal")).toBe(false);
  });
});
