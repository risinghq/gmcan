import type { PublicResearch, ResearchPublication, ResearchRef } from "@gmcan/contracts/public";

import { db, readBatch } from "../../db/client.js";
import type { Locale } from "../../lib/public-locale.js";
import { assetUrl } from "../assets/urls.js";
import { listPublications } from "../publication/queries.js";
import { parseThesisTopics } from "./thesis-topics.js";

function readResearchRows(locale: Locale) {
  return readBatch([
    db
      .selectFrom("research_line")
      .innerJoin("research_line_translation", "research_line_translation.researchLineId", "research_line.id")
      .select([
        "research_line.id as id",
        "research_line.photoAssetId as photoAssetId",
        "research_line.glyph as glyph",
        "research_line_translation.name as name",
        "research_line_translation.description as description",
        "research_line_translation.systems as systems",
        "research_line_translation.thesisTopics as thesisTopics",
      ])
      .where("research_line_translation.locale", "=", locale)
      .orderBy("research_line.id"),
    db
      .selectFrom("method")
      .innerJoin("method_translation", "method_translation.methodId", "method.id")
      .select([
        "method.id as id",
        "method.photoAssetId as photoAssetId",
        "method.glyph as glyph",
        "method_translation.name as name",
        "method_translation.summary as summary",
        "method_translation.description as description",
      ])
      .where("method_translation.locale", "=", locale)
      .orderBy("method.id"),
    db.selectFrom("research_line_method").select(["researchLineId", "methodId"]),
    db
      .selectFrom("method_software")
      .innerJoin("software_translation", "software_translation.softwareId", "method_software.softwareId")
      .select([
        "method_software.methodId as methodId",
        "method_software.softwareId as id",
        "software_translation.name as name",
      ])
      .where("software_translation.locale", "=", locale)
      .orderBy("method_software.softwareId"),
    db.selectFrom("publication_research_line").select(["publicationId", "researchLineId"]),
    db
      .selectFrom("project")
      .innerJoin("project_translation", "project_translation.projectId", "project.id")
      .select([
        "project.researchLineId as researchLineId",
        "project.code as code",
        "project_translation.title as title",
      ])
      .where("project_translation.locale", "=", locale)
      .where("project.endDate", "is", null)
      .orderBy("project.startDate", "desc"),
  ]);
}

function toResearchPublication({ id, title, doi, publishedAt, kindCode, subtype }: ResearchPublication) {
  return { id, title, doi, publishedAt, kindCode, subtype };
}

export async function getPublicResearch(locale: Locale): Promise<PublicResearch> {
  const [[lines, methods, lineMethods, methodSoftware, linePublications, projects], publications] = await Promise.all([
    readResearchRows(locale),
    listPublications(locale, { onResearchLine: true }),
  ]);

  const lineRefs = new Map<number, ResearchRef>(lines.map((line) => [line.id, { id: line.id, name: line.name }]));
  const methodRefs = new Map<number, ResearchRef>(
    methods.map((method) => [method.id, { id: method.id, name: method.name }]),
  );

  return {
    lines: lines.map((line) => {
      const publicationIds = new Set(
        linePublications.filter((link) => link.researchLineId === line.id).map((link) => link.publicationId),
      );
      return {
        id: line.id,
        name: line.name,
        description: line.description,
        systems: line.systems,
        thesisTopics: parseThesisTopics(line.thesisTopics, `research_line:${line.id}:${locale}`),
        asset: assetUrl(line.photoAssetId),
        glyph: line.glyph,
        methods: lineMethods
          .filter((link) => link.researchLineId === line.id)
          .flatMap((link) => methodRefs.get(link.methodId) ?? [])
          .toSorted((a, b) => a.id - b.id),
        publications: publications
          .filter((publication) => publicationIds.has(publication.id))
          .map(toResearchPublication),
        ongoingProjects: projects
          .filter((project) => project.researchLineId === line.id)
          .map(({ code, title }) => ({ code, title })),
      };
    }),
    methods: methods.map((method) => ({
      id: method.id,
      name: method.name,
      summary: method.summary,
      description: method.description,
      asset: assetUrl(method.photoAssetId),
      glyph: method.glyph,
      lines: lineMethods
        .filter((link) => link.methodId === method.id)
        .flatMap((link) => lineRefs.get(link.researchLineId) ?? [])
        .toSorted((a, b) => a.id - b.id),
      software: methodSoftware.filter((link) => link.methodId === method.id).map(({ id, name }) => ({ id, name })),
    })),
  };
}
