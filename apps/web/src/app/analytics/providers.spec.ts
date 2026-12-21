import { describe, expect, it } from "vitest";

import { idFrom } from "./providers";

describe("idFrom", () => {
  const token = "f".repeat(32);

  it.each([
    ["cloudflare", ` ${token} `, token],
    ["cloudflare", `<script defer src='beacon.min.js' data-cf-beacon='{"token": "${token}"}'></script>`, token],
    ["google", "G-AB12CD34EF", "G-AB12CD34EF"],
    [
      "google",
      `<script async src="https://www.googletagmanager.com/gtag/js?id=G-AB12CD34EF"></script>`,
      "G-AB12CD34EF",
    ],
    ["clarity", "https://clarity.microsoft.com/projects/view/abcde12345/settings", "abcde12345"],
    [
      "clarity",
      `t.src="https://www.clarity.ms/tag/"+i;})(window, document, "clarity", "script", "abcde12345");`,
      "abcde12345",
    ],
    ["google", "UA-12345-1", null],
    ["cloudflare", `${token}ff`, null],
  ] as const)("finds the %s identifier in what was pasted", (provider, pasted, id) => {
    expect(idFrom(provider, pasted)).toBe(id);
  });
});
