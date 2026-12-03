import type { PublicationAuthorWrite, PublicationSubtypeWrite, PublicationWrite } from "@gmcan/contracts/admin";
import type { RawBuilder } from "kysely";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";

export async function createPublication(data: PublicationWrite, file: SlotFile | null = null) {
  const publicationId = lastInsertId("publication");
  const now = new Date().toISOString();
  const results = await atomic([
    db.insertInto("publication").values({
      kindCode: data.subtype.kindCode,
      doi: data.doi,
      url: data.url,
      publishedAt: data.publishedAt,
      createdAt: now,
      updatedAt: now,
    }),
    translationsInsert(publicationId, data.translations),
    subtypeInsert(publicationId, data.subtype),
    authorsInsert(publicationId, data.authors),
    ...researchLinesInsert(publicationId, data.researchLineIds),
    ...(await slotWrite("publication", "file", publicationId, file)),
  ]);
  return insertedId(results, 0);
}

type PublicationRef = number | RawBuilder<number>;

function translationsInsert(publicationId: PublicationRef, translations: PublicationWrite["translations"]) {
  return db.insertInto("publication_translation").values(
    Object.entries(translations).map(([locale, tr]) => ({
      publicationId,
      locale,
      title: tr.title,
      abstract: tr.abstract,
    })),
  );
}

function subtypeInsert(publicationId: PublicationRef, subtype: PublicationSubtypeWrite) {
  if (subtype.kindCode === "journal_article") {
    return db.insertInto("journal_article").values({
      publicationId,
      journalId: subtype.journalArticle.journalId,
      issue: subtype.journalArticle.issue,
    });
  }
  if (subtype.kindCode === "conference_paper") {
    return db.insertInto("conference_paper").values({ publicationId, eventId: subtype.conferencePaper.eventId });
  }
  return db.insertInto("thesis").values({
    publicationId,
    universityId: subtype.thesis.universityId,
    thesisKindCode: subtype.thesis.thesisKindCode,
  });
}

/** The write schema requires at least one author, so the insert is never empty. */
function authorsInsert(publicationId: PublicationRef, authors: PublicationAuthorWrite[]) {
  return db.insertInto("publication_author").values(
    authors.map((author) => ({
      publicationId,
      authorOrder: author.authorOrder,
      externalName: author.kind === "external" ? author.externalName : null,
      memberId: author.kind === "registered" ? author.memberId : null,
    })),
  );
}

function researchLinesInsert(publicationId: PublicationRef, researchLineIds: number[]) {
  if (researchLineIds.length === 0) return [];
  return [
    db
      .insertInto("publication_research_line")
      .values(researchLineIds.map((researchLineId) => ({ publicationId, researchLineId }))),
  ];
}

export async function updatePublication(id: number, data: PublicationWrite, file: SlotFile | null = null) {
  await atomic([
    db
      .updateTable("publication")
      .set({
        kindCode: data.subtype.kindCode,
        doi: data.doi,
        url: data.url,
        publishedAt: data.publishedAt,
        updatedAt: new Date().toISOString(),
      })
      .where("id", "=", id),
    db.deleteFrom("journal_article").where("publicationId", "=", id),
    db.deleteFrom("conference_paper").where("publicationId", "=", id),
    db.deleteFrom("thesis").where("publicationId", "=", id),
    subtypeInsert(id, data.subtype),
    db.deleteFrom("publication_translation").where("publicationId", "=", id),
    translationsInsert(id, data.translations),
    db.deleteFrom("publication_author").where("publicationId", "=", id),
    authorsInsert(id, data.authors),
    db.deleteFrom("publication_research_line").where("publicationId", "=", id),
    ...researchLinesInsert(id, data.researchLineIds),
    ...(await slotWrite("publication", "file", id, file)),
  ]);
}

export async function deletePublication(id: number) {
  await atomic([
    db.deleteFrom("publication_author").where("publicationId", "=", id),
    db.deleteFrom("publication_research_line").where("publicationId", "=", id),
    db.deleteFrom("journal_article").where("publicationId", "=", id),
    db.deleteFrom("conference_paper").where("publicationId", "=", id),
    db.deleteFrom("thesis").where("publicationId", "=", id),
    db.deleteFrom("publication").where("id", "=", id),
  ]);
}
