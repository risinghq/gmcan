import type { Locale } from "@gmcan/contracts/locale";
import type { PublicationAuthor } from "@gmcan/contracts/public";

import { db, queryInChunks } from "../../db/client.js";
import { translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";
import { memberFullName } from "../member/name.js";

/** The authors of every publication, in author order. */
export async function authorsByPublicationIds(publicationIds: number[]): Promise<Map<number, PublicationAuthor[]>> {
  const rows = await queryInChunks(publicationIds, (chunk) =>
    db
      .selectFrom("publication_author")
      .leftJoin("member", "member.id", "publication_author.memberId")
      .select([
        "publication_author.publicationId",
        "publication_author.authorOrder",
        "publication_author.externalName",
        "publication_author.memberId",
        "member.slug as memberSlug",
        "member.firstName as memberFirstName",
        "member.lastName as memberLastName",
        "member.maternalName as memberMaternalName",
        "member.photoAssetId as memberPhotoAssetId",
      ])
      .where("publication_author.publicationId", "in", chunk)
      .orderBy("publication_author.authorOrder", "asc")
      .execute(),
  );

  const authors = new Map<number, PublicationAuthor[]>(publicationIds.map((id) => [id, []]));
  for (const row of rows) {
    const name = memberFullName({
      firstName: row.memberFirstName,
      lastName: row.memberLastName,
      maternalName: row.memberMaternalName,
    });
    authors.get(row.publicationId)?.push(
      row.memberId
        ? ({
            kind: "registered",
            authorOrder: row.authorOrder,
            memberId: row.memberId,
            memberSlug: row.memberSlug ?? "",
            name,
            photoUrl: assetUrl(row.memberPhotoAssetId),
          } satisfies PublicationAuthor)
        : ({
            kind: "external",
            authorOrder: row.authorOrder,
            name: row.externalName ?? "",
          } satisfies PublicationAuthor),
    );
  }
  return authors;
}

export async function researchLineIdsByPublicationIds(publicationIds: number[]): Promise<Map<number, number[]>> {
  const rows = await queryInChunks(publicationIds, (chunk) =>
    db
      .selectFrom("publication_research_line")
      .select(["publicationId", "researchLineId"])
      .where("publicationId", "in", chunk)
      .orderBy("researchLineId")
      .execute(),
  );

  const lines = new Map<number, number[]>(publicationIds.map((id) => [id, []]));
  for (const row of rows) lines.get(row.publicationId)?.push(row.researchLineId);
  return lines;
}

/** The journal, event with its place, or university that each publication appeared in. */
export async function venuesByPublicationIds(
  publicationIds: number[],
  locale: Locale,
): Promise<Map<number, (string | null)[]>> {
  const event = translated("event", locale);
  const rows = await queryInChunks(publicationIds, (chunk) =>
    db
      .selectFrom("publication")
      .leftJoin("journal", "journal.id", "publication.journalId")
      .leftJoin("event", "event.id", "publication.eventId")
      .leftJoin("university", "university.id", "publication.universityId")
      .select([
        "publication.id as id",
        "journal.name as journal",
        event("name").as("event"),
        event("city").as("city"),
        event("country").as("country"),
        translated("university", locale)("name").as("university"),
      ])
      .where("publication.id", "in", chunk)
      .execute(),
  );
  return new Map(rows.map((row) => [row.id, [row.journal, row.event, row.city, row.country, row.university]]));
}
