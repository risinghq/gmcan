import { beforeAll, describe, expect, test } from "bun:test";

import type { PublicationAuthorWrite, PublicationWrite } from "@gmcan/contracts/admin";

import { app } from "../app.js";
import { db } from "../db/client.js";
import { createPublication } from "../services/publication/commands.js";
import { seedMember, signIn } from "./factories.js";

const PASSWORD = "correct horse battery";
const EMAIL = "own.visitor@example.test";
const OWN = "/admin/account/publications";

let cookie = "";
let me = 0;
let other = 0;
let universityId = 0;
let eventId = 0;

function send(method: string, path: string, body?: unknown) {
  return app.request(path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

function byline(...memberIds: number[]): PublicationAuthorWrite[] {
  return memberIds.map((memberId, index) => ({ kind: "registered", memberId, authorOrder: index + 1 }));
}

function thesis(authors: PublicationAuthorWrite[], title = "Tesis"): PublicationWrite {
  return {
    publishedAt: "2026-05-01",
    doi: null,
    url: null,
    subtype: { kindCode: "thesis", thesis: { universityId, thesisKindCode: "undergraduate" } },
    translations: { es: { title, abstract: "Resumen" }, en: { title: "Thesis", abstract: "Abstract" } },
    authors,
    researchLineIds: [],
  };
}

function paper(authors: PublicationAuthorWrite[]): PublicationWrite {
  return { ...thesis(authors), subtype: { kindCode: "conference_paper", conferencePaper: { eventId } } };
}

beforeAll(async () => {
  me = await seedMember({ email: EMAIL, password: PASSWORD, roleCode: "visitor" });
  other = await seedMember();
  universityId = Number(
    (await db.insertInto("university").values({ translations: "{}" }).executeTakeFirstOrThrow()).insertId,
  );
  eventId = Number((await db.insertInto("event").values({ translations: "{}" }).executeTakeFirstOrThrow()).insertId);
  cookie = await signIn(EMAIL, PASSWORD);
});

describe("a visitor's own publications", () => {
  test("adds a thesis of their own and edits it", async () => {
    const res = await send("POST", OWN, thesis(byline(me)));
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: number };

    expect((await send("PUT", `${OWN}/${id}`, thesis(byline(me, other), "Tesis final"))).status).toBe(200);
    const stored = await (await send("GET", `${OWN}/${id}`)).json();
    expect(stored).toMatchObject(thesis(byline(me, other), "Tesis final"));
  });

  test("cannot add a thesis for someone else, or an article or abstract", async () => {
    expect((await send("POST", OWN, thesis(byline(other, me)))).status).toBe(403);
    expect((await send("POST", OWN, paper(byline(me)))).status).toBe(403);
  });

  test("edits an abstract as its main author, without giving it away or changing its kind", async () => {
    const id = await createPublication(paper(byline(me, other)));

    expect((await send("PUT", `${OWN}/${id}`, paper(byline(me)))).status).toBe(200);
    expect((await send("PUT", `${OWN}/${id}`, paper(byline(other, me)))).status).toBe(403);
    expect((await send("PUT", `${OWN}/${id}`, thesis(byline(me)))).status).toBe(403);
  });

  test("reads but does not edit what they co-authored", async () => {
    const id = await createPublication(paper(byline(other, me)));

    expect((await send("GET", `${OWN}/${id}`)).status).toBe(200);
    expect((await send("PUT", `${OWN}/${id}`, paper(byline(me, other)))).status).toBe(403);
  });

  test("does not reach the publications of others", async () => {
    const id = await createPublication(paper(byline(other)));

    expect((await send("GET", `${OWN}/${id}`)).status).toBe(404);
    expect((await send("PUT", `${OWN}/${id}`, paper(byline(me)))).status).toBe(404);
    expect((await send("PUT", `/admin/publications/${id}`, paper(byline(me)))).status).toBe(403);
  });
});
