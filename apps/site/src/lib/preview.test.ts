import { expect, test } from "bun:test";

import { readDraft } from "./preview";

const EMPTY_NEWS = {
  kind: "news",
  content: {
    title: "",
    summary: "",
    body: "",
    asset: null,
    publishedAt: "2026-12-01",
    newsKindName: "",
    authorName: "",
    authorSlug: "",
    authorPhotoUrl: null,
  },
};

function posted(body: string, type = "application/json") {
  return readDraft(new Request("http://site/preview", { method: "POST", body, headers: { "Content-Type": type } }));
}

test("accepts a draft whose texts are still empty", async () => {
  expect(await posted(JSON.stringify(EMPTY_NEWS), "application/json; charset=utf-8")).toEqual(EMPTY_NEWS);
});

test("refuses the content types a form on another site can send", async () => {
  expect(await posted(JSON.stringify(EMPTY_NEWS), "text/plain")).toBe(415);
  expect(await posted("kind=news", "application/x-www-form-urlencoded")).toBe(415);
});

test("refuses broken JSON, an unknown kind and a date the page could not show", async () => {
  expect(await posted("{")).toBe(422);
  expect(await posted(JSON.stringify({ ...EMPTY_NEWS, kind: "member" }))).toBe(422);
  const undated = { ...EMPTY_NEWS, content: { ...EMPTY_NEWS.content, publishedAt: "" } };
  expect(await posted(JSON.stringify(undated))).toBe(422);
});

test("has no page to open", async () => {
  expect(await readDraft(new Request("http://site/preview"))).toBe(404);
});
