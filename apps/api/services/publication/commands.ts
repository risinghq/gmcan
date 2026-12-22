import type { PublicationAuthorWrite, PublicationSubtypeWrite, PublicationWrite } from "@gmcan/contracts/admin";
import type { RawBuilder } from "kysely";

import { atomic, db, insertedId, lastInsertId } from "../../db/client.js";
import { slotWrite } from "../assets/service.js";
import type { SlotFile } from "../assets/types.js";

export async function createPublication(data: PublicationWrite, file: SlotFile | null = null) {
  const publicationId = lastInsertId("publication");
  const now = new Date().toISOString();
  const results = await atomic([
    db.insertInto("publication").values({ ...toPublicationRow(data), createdAt: now, updatedAt: now }),
    authorsInsert(publicationId, data.authors),
    ...researchLinesInsert(publicationId, data.researchLineIds),
    ...(await slotWrite("publication", "file", publicationId, file)),
  ]);
  return insertedId(results, 0);
}

function toPublicationRow(data: PublicationWrite) {
  return {
    ...subtypeColumns(data.subtype),
    doi: data.doi,
    url: data.url,
    publishedAt: data.publishedAt,
    translations: JSON.stringify(data.translations),
  };
}

/** Sets the columns of every kind, so a change of kind clears the old ones. */
function subtypeColumns(subtype: PublicationSubtypeWrite) {
  const article = subtype.kindCode === "journal_article" ? subtype.journalArticle : null;
  const paper = subtype.kindCode === "conference_paper" ? subtype.conferencePaper : null;
  const thesis = subtype.kindCode === "thesis" ? subtype.thesis : null;
  return {
    kindCode: subtype.kindCode,
    journalId: article?.journalId ?? null,
    issue: article?.issue ?? null,
    eventId: paper?.eventId ?? null,
    universityId: thesis?.universityId ?? null,
    thesisKindCode: thesis?.thesisKindCode ?? null,
  };
}

type PublicationRef = number | RawBuilder<number>;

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
      .set({ ...toPublicationRow(data), updatedAt: new Date().toISOString() })
      .where("id", "=", id),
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
    db.deleteFrom("publication").where("id", "=", id),
  ]);
}
