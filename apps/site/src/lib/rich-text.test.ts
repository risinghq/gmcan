import { expect, test } from "bun:test";

import { richText } from "./rich-text";

test("keeps what the editor writes", () => {
  const html =
    '<h2>Título</h2><p>Un <strong>texto</strong> <em>con</em> <u>formato</u> y <a href="https://uni.edu.pe" target="_blank" rel="noopener">enlace</a></p><ul><li><p>uno</p></li></ul>';
  expect(richText(html)).toBe(html);
});

test.each([
  ["a script", "<p>a</p><script>alert(1)</script>", "<p>a</p>"],
  ["an event handler", '<img src="/a.png" onerror="alert(1)">', '<img src="/a.png" />'],
  ["a script link", '<a href="java\tscript:alert(1)">a</a>', "<a>a</a>"],
  ["a frame", '<iframe src="https://example.com"></iframe><p>a</p>', "<p>a</p>"],
  ["a style", '<p style="position:fixed">a</p>', "<p>a</p>"],
])("removes %s", (_name, html, clean) => {
  expect(richText(html)).toBe(clean);
});
