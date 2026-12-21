import type { AdminPublicationSubtype, PublicationSubtypeWrite } from "@gmcan/contracts/admin";
import { DEFAULT_LOCALE, type Locale } from "@gmcan/contracts/locale";
import type { PublicationAuthor } from "@gmcan/contracts/public";

import { db, queryInChunks } from "../../db/client.js";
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

export async function subtypeByPublicationIds(publicationIds: number[]) {
  const [journalRows, conferenceRows, thesisRows] = await Promise.all([
    queryInChunks(publicationIds, (chunk) =>
      db.selectFrom("journal_article").selectAll().where("publicationId", "in", chunk).execute(),
    ),
    queryInChunks(publicationIds, (chunk) =>
      db.selectFrom("conference_paper").selectAll().where("publicationId", "in", chunk).execute(),
    ),
    queryInChunks(publicationIds, (chunk) =>
      db.selectFrom("thesis").selectAll().where("publicationId", "in", chunk).execute(),
    ),
  ]);

  const subtypes = new Map<number, PublicationSubtypeWrite>();
  for (const row of journalRows) {
    subtypes.set(row.publicationId, {
      kindCode: "journal_article",
      journalArticle: { journalId: row.journalId, issue: row.issue },
    });
  }
  for (const row of conferenceRows) {
    subtypes.set(row.publicationId, { kindCode: "conference_paper", conferencePaper: { eventId: row.eventId } });
  }
  for (const row of thesisRows) {
    subtypes.set(row.publicationId, {
      kindCode: "thesis",
      thesis: { universityId: row.universityId, thesisKindCode: row.thesisKindCode },
    });
  }

  return subtypes;
}

/** The journal, event with its place, or university that each publication appeared in. */
export async function venuesByPublicationIds(
  publicationIds: number[],
  locale: Locale,
): Promise<Map<number, (string | null)[]>> {
  const rows = await queryInChunks(publicationIds, (chunk) =>
    db
      .selectFrom("publication")
      .leftJoin("journal_article", "journal_article.publicationId", "publication.id")
      .leftJoin("journal", "journal.id", "journal_article.journalId")
      .leftJoin("conference_paper", "conference_paper.publicationId", "publication.id")
      .leftJoin("event_translation", (join) =>
        join
          .onRef("event_translation.eventId", "=", "conference_paper.eventId")
          .on("event_translation.locale", "=", locale),
      )
      .leftJoin("thesis", "thesis.publicationId", "publication.id")
      .leftJoin("university_translation", (join) =>
        join
          .onRef("university_translation.universityId", "=", "thesis.universityId")
          .on("university_translation.locale", "=", locale),
      )
      .select([
        "publication.id as id",
        "journal.name as journal",
        "event_translation.name as event",
        "event_translation.city as city",
        "event_translation.country as country",
        "university_translation.name as university",
      ])
      .where("publication.id", "in", chunk)
      .execute(),
  );
  return new Map(rows.map((row) => [row.id, [row.journal, row.event, row.city, row.country, row.university]]));
}

export async function adminSubtypeByPublicationIds(
  publicationIds: number[],
  locale: Locale = DEFAULT_LOCALE,
): Promise<Map<number, AdminPublicationSubtype>> {
  const [journalRows, conferenceRows, thesisRows] = await Promise.all([
    queryInChunks(publicationIds, (chunk) =>
      db
        .selectFrom("journal_article")
        .innerJoin("journal", "journal.id", "journal_article.journalId")
        .select([
          "journal_article.publicationId as publicationId",
          "journal_article.journalId as journalId",
          "journal.name as journalName",
          "journal_article.issue as issue",
        ])
        .where("journal_article.publicationId", "in", chunk)
        .execute(),
    ),
    queryInChunks(publicationIds, (chunk) =>
      db
        .selectFrom("conference_paper")
        .leftJoin("event_translation", (join) =>
          join
            .onRef("event_translation.eventId", "=", "conference_paper.eventId")
            .on("event_translation.locale", "=", locale),
        )
        .select([
          "conference_paper.publicationId as publicationId",
          "conference_paper.eventId as eventId",
          "event_translation.name as eventName",
        ])
        .where("conference_paper.publicationId", "in", chunk)
        .execute(),
    ),
    queryInChunks(publicationIds, (chunk) =>
      db
        .selectFrom("thesis")
        .leftJoin("university_translation", (join) =>
          join
            .onRef("university_translation.universityId", "=", "thesis.universityId")
            .on("university_translation.locale", "=", locale),
        )
        .leftJoin("thesis_kind_translation", (join) =>
          join
            .onRef("thesis_kind_translation.thesisKindCode", "=", "thesis.thesisKindCode")
            .on("thesis_kind_translation.locale", "=", locale),
        )
        .select([
          "thesis.publicationId as publicationId",
          "thesis.universityId as universityId",
          "university_translation.name as universityName",
          "thesis.thesisKindCode as thesisKindCode",
          "thesis_kind_translation.name as thesisKindName",
        ])
        .where("thesis.publicationId", "in", chunk)
        .execute(),
    ),
  ]);

  const subtypes = new Map<number, AdminPublicationSubtype>();
  for (const row of journalRows) {
    subtypes.set(row.publicationId, {
      kindCode: "journal_article",
      journalArticle: {
        journalId: row.journalId,
        journalName: row.journalName,
        issue: row.issue,
      },
    });
  }
  for (const row of conferenceRows) {
    subtypes.set(row.publicationId, {
      kindCode: "conference_paper",
      conferencePaper: {
        eventId: row.eventId,
        eventName: row.eventName ?? "",
      },
    });
  }
  for (const row of thesisRows) {
    subtypes.set(row.publicationId, {
      kindCode: "thesis",
      thesis: {
        universityId: row.universityId,
        universityName: row.universityName ?? "",
        thesisKindCode: row.thesisKindCode,
        thesisKindName: row.thesisKindName ?? "",
      },
    });
  }

  return subtypes;
}
