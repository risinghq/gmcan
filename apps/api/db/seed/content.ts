import { DEFAULT_LOCALE, type Translations, translationsBy } from "@gmcan/contracts/locale";

import { distinctSlugs } from "../../lib/slug.js";
import { storedNewsTranslations } from "../../lib/translations.js";
import { db } from "../client.js";
import { insertInChunks } from "./chunks.js";
import { seedData } from "./data.js";
import { memberIdsByEmail } from "./members.js";
import { today } from "./rows.js";

const nameTranslations = (name: Translations<string>) => translationsBy((locale) => ({ name: name[locale] }));

function memberId(ids: Map<string, number>, email: string): number {
  const id = ids.get(email);
  if (id === undefined) throw new Error(`Seed member not found: ${email}`);
  return id;
}

export async function seedNewsKinds() {
  await insertInChunks(
    seedData.newsKinds.map((kind) => ({ id: kind.id, translations: JSON.stringify(nameTranslations(kind.name)) })),
    (chunk) =>
      db
        .insertInto("news_kind")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedNews() {
  const news = seedData.news;
  const members = await memberIdsByEmail();
  const slugs = distinctSlugs(news.map((item) => item.translations[DEFAULT_LOCALE].title));

  await insertInChunks(
    news.map((item, index) => ({
      id: item.id,
      slug: slugs[index] ?? "",
      statusCode: item.statusCode,
      publishedAt: item.publishedAt,
      authorId: memberId(members, item.authorEmail),
      newsKindId: item.newsKindId,
      translations: storedNewsTranslations(item.translations),
      createdAt: item.publishedAt,
      updatedAt: item.publishedAt,
    })),
    (chunk) =>
      db
        .insertInto("news")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedJournals() {
  await insertInChunks(seedData.journals, (chunk) =>
    db
      .insertInto("journal")
      .values(chunk)
      .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedFundingSources() {
  await insertInChunks(seedData.fundingSources, (chunk) =>
    db
      .insertInto("funding_source")
      .values(chunk)
      .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedUniversities() {
  await insertInChunks(
    seedData.universities.map((university) => ({
      id: university.id,
      translations: JSON.stringify(nameTranslations(university.name)),
    })),
    (chunk) =>
      db
        .insertInto("university")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedEvents() {
  await insertInChunks(
    seedData.events.map((event) => ({ id: event.id, translations: JSON.stringify(event.translations) })),
    (chunk) =>
      db
        .insertInto("event")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedProjects() {
  const projects = seedData.projects;
  const members = await memberIdsByEmail();

  await insertInChunks(
    projects.map((project) => ({
      id: project.id,
      code: project.code,
      fundedAmountMinor: project.fundedAmountMinor,
      statusCode: project.statusCode,
      startDate: project.startDate,
      endDate: project.endDate,
      researchLineId: project.researchLineId,
      currencyCode: project.currencyCode,
      fundingSourceId: project.fundingSourceId,
      translations: JSON.stringify(project.translations),
      createdAt: today,
      updatedAt: today,
    })),
    (chunk) =>
      db
        .insertInto("project")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );

  await insertInChunks(
    projects.flatMap((project) =>
      project.memberEmails.map((email) => ({ projectId: project.id, memberId: memberId(members, email) })),
    ),
    (chunk) =>
      db
        .insertInto("project_member")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}

export async function seedPublications() {
  const publications = seedData.publications;
  const members = await memberIdsByEmail();

  await insertInChunks(
    publications.map((publication) => ({
      id: publication.id,
      kindCode: publication.kindCode,
      doi: publication.doi,
      url: publication.url ?? null,
      publishedAt: publication.publishedAt,
      journalId: publication.kindCode === "journal_article" ? publication.journalId : null,
      issue: publication.kindCode === "journal_article" ? publication.issue : null,
      eventId: publication.kindCode === "conference_paper" ? publication.eventId : null,
      universityId: publication.kindCode === "thesis" ? publication.universityId : null,
      thesisKindCode: publication.kindCode === "thesis" ? publication.thesisKindCode : null,
      translations: JSON.stringify(publication.translations),
      createdAt: today,
      updatedAt: today,
    })),
    (chunk) =>
      db
        .insertInto("publication")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );

  await insertInChunks(
    publications.flatMap((publication) =>
      publication.authors.map((author, index) => ({
        publicationId: publication.id,
        authorOrder: index + 1,
        memberId: "email" in author ? memberId(members, author.email) : null,
        externalName: "name" in author ? author.name : null,
      })),
    ),
    (chunk) =>
      db
        .insertInto("publication_author")
        .values(chunk)
        .onConflict((oc) => oc.doNothing()),
  );
}
