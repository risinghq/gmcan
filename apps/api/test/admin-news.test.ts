import { beforeAll, describe, expect, test } from "bun:test";

import {
  type AdminNews,
  AdminNewsListResponseSchema,
  type NewsTranslation,
  type NewsWrite,
} from "@gmcan/contracts/admin";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { seedMember, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const ADMIN = "news.admin@example.test";

let admin = "";
let authorId = 0;

function send(method: string, path: string, body?: unknown) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", cookie: admin },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function text(title: string): NewsTranslation {
  return { title, summary: `${title} summary`, body: `<p>${title} body</p>` };
}

function write(overrides: Partial<NewsWrite> = {}): NewsWrite {
  return {
    statusCode: "published",
    publishedAt: "2026-03-04",
    authorId,
    newsKindCode: "research",
    translations: { es: text("Noticia"), en: text("News") },
    ...overrides,
  };
}

async function create(body: NewsWrite): Promise<number> {
  const res = await send("POST", "/admin/news", body);
  expect(res.status).toBe(201);
  return ((await res.json()) as { id: number }).id;
}

function sendWithFile(method: string, path: string, body: NewsWrite, file: File) {
  const form = new FormData();
  form.set("data", JSON.stringify(body));
  form.set("file", file);
  return app.request(path, { method, headers: { cookie: admin }, body: form });
}

const photo = () => new File([new Uint8Array([1, 2, 3])], "foto.png", { type: "image/png" });

async function rowCount(table: "news" | "asset"): Promise<number> {
  const { count } = await db
    .selectFrom(table)
    .select((eb) => eb.fn.countAll<number>().as("count"))
    .executeTakeFirstOrThrow();
  return Number(count);
}

async function read(id: number): Promise<AdminNews> {
  const res = await send("GET", `/admin/news/${id}`);
  expect(res.status).toBe(200);
  return (await res.json()) as AdminNews;
}

beforeAll(async () => {
  authorId = await seedMember({ email: ADMIN, password: PASSWORD, roleCode: "administrator" });
  admin = await signIn(ADMIN, PASSWORD);
});

describe("admin news", () => {
  test("a created item reads back with every locale", async () => {
    const body = write();
    const id = await create(body);

    const item = await read(id);
    expect(item).toMatchObject({
      id,
      statusCode: "published",
      publishedAt: body.publishedAt,
      authorId,
      newsKindCode: "research",
      translations: body.translations,
      asset: null,
    });
  });

  test("an update replaces the translations", async () => {
    const id = await create(write());
    const changed = write({ translations: { es: text("Cambiada"), en: text("Changed") } });

    expect((await send("PUT", `/admin/news/${id}`, changed)).status).toBe(200);

    const item = await read(id);
    expect(item.translations).toEqual(changed.translations);
  });

  test("an item and its photo save in one request", async () => {
    const res = await sendWithFile("POST", "/admin/news", write(), photo());
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: number };

    const row = await db.selectFrom("news").select("photoAssetId").where("id", "=", id).executeTakeFirstOrThrow();
    const asset = await db
      .selectFrom("asset")
      .selectAll()
      .where("id", "=", row.photoAssetId!)
      .executeTakeFirstOrThrow();
    expect(asset).toMatchObject({ fileName: "foto.png", deletedAt: null });
    expect((await read(id)).asset).not.toBeNull();
  });

  test("a photo the slot refuses leaves no item behind", async () => {
    const before = await rowCount("news");
    const note = new File(["not an image"], "nota.txt", { type: "text/plain" });

    expect((await sendWithFile("POST", "/admin/news", write(), note)).status).toBe(400);
    expect(await rowCount("news")).toBe(before);
  });

  test("an update of a missing item stores no photo", async () => {
    const before = await rowCount("asset");

    expect((await sendWithFile("PUT", "/admin/news/999999", write(), photo())).status).toBe(404);
    expect(await rowCount("asset")).toBe(before);
  });

  test("refuses an item without every locale or with an empty title", async () => {
    const missing = await send("POST", "/admin/news", { ...write(), translations: { es: text("Noticia") } });
    expect(missing.status).toBe(400);

    const blank = await send(
      "POST",
      "/admin/news",
      write({ translations: { es: text("Noticia"), en: { ...text("News"), title: " " } } }),
    );
    expect(blank.status).toBe(400);
  });

  test("a draft saves with blank text, and publishing it needs every text", async () => {
    const blank = { title: "", summary: "", body: "" };
    const unfinished = { ...write().translations, es: { ...blank, title: "Idea" }, en: blank };
    const id = await create(write({ statusCode: "draft", translations: unfinished }));
    expect((await read(id)).translations).toEqual(unfinished);

    const early = await send("PUT", `/admin/news/${id}`, write({ translations: unfinished }));
    expect(early.status).toBe(400);
    const untitled = write({ statusCode: "draft", translations: { es: blank, en: text("News") } });
    expect((await send("POST", "/admin/news", untitled)).status).toBe(400);
  });

  test("a slug follows the title of a draft and stays once published", async () => {
    const slugOf = async () =>
      (await db.selectFrom("news").select("slug").where("id", "=", id).executeTakeFirst())?.slug;
    const id = await create(
      write({ statusCode: "draft", translations: { es: text("Título provisional"), en: text("News") } }),
    );

    await send("PUT", `/admin/news/${id}`, write({ translations: { es: text("Título final"), en: text("News") } }));
    expect(await slugOf()).toBe("titulo-final");
    await send("PUT", `/admin/news/${id}`, write({ translations: { es: text("Título corregido"), en: text("News") } }));
    expect(await slugOf()).toBe("titulo-final");
  });

  test("a draft is hidden from the public site until it is published", async () => {
    const id = await create(write({ statusCode: "draft" }));
    const { slug } = await db.selectFrom("news").select("slug").where("id", "=", id).executeTakeFirstOrThrow();
    expect((await app.request(`/api/news/${slug}`)).status).toBe(404);

    expect((await send("PUT", `/admin/news/${id}`, write())).status).toBe(200);
    const pub = await app.request(`/api/news/${slug}`, { headers: { "accept-language": "en" } });
    expect(pub.status).toBe(200);
    expect(await pub.json()).toMatchObject({ id, title: "News" });
  });

  test("the list matches its contract and filters by author", async () => {
    const id = await create(write({ statusCode: "draft" }));

    const res = await send("GET", `/admin/news?authorId=${authorId}&statusCode=draft&sortBy=title&sortOrder=asc`);
    expect(res.status).toBe(200);
    const list = AdminNewsListResponseSchema.parse(await res.json());
    expect(list.items.map((item) => item.id)).toContain(id);
    expect(list.items.every((item) => item.authorId === authorId && item.statusCode === "draft")).toBe(true);
  });

  test("the list refuses an unknown sort", async () => {
    expect((await send("GET", "/admin/news?sortBy=priority")).status).toBe(400);
  });

  test("a deleted item is not found", async () => {
    const id = await create(write());

    expect((await send("DELETE", `/admin/news/${id}`)).status).toBe(200);
    expect((await send("GET", `/admin/news/${id}`)).status).toBe(404);
  });

  test("an anonymous request may not write", async () => {
    const res = await app.request("/admin/news", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(write()),
    });
    expect(res.status).toBe(401);
  });
});
