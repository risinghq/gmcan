import type { Locale } from "@gmcan/contracts/locale";
import type { PublicResearch, ResearchPublication, ResearchRef } from "@gmcan/contracts/public";

import { db, readBatch } from "../../db/client.js";
import { translated } from "../../lib/translations.js";
import { assetUrl } from "../assets/urls.js";
import { listPublications } from "../publication/queries.js";
import { parseThesisTopics } from "./thesis-topics.js";

function readResearchRows(locale: Locale) {
  const line = translated("research_line", locale);
  const method = translated("method", locale);
  return readBatch([
    db
      .selectFrom("research_line")
      .select(["id", "photoAssetId", "glyph"])
      .select([
        line("name").as("name"),
        line("description").as("description"),
        line("systems").as("systems"),
        line("thesisTopics").as("thesisTopics"),
      ])
      .orderBy("id"),
    db
      .selectFrom("method")
      .select(["id", "photoAssetId", "glyph"])
      .select([method("name").as("name"), method("summary").as("summary"), method("description").as("description")])
      .orderBy("id"),
    db.selectFrom("research_line_method").select(["researchLineId", "methodId"]),
    db
      .selectFrom("method_software")
      .innerJoin("software", "software.id", "method_software.softwareId")
      .select(["method_software.methodId", "software.id", translated("software", locale)("name").as("name")])
      .orderBy("software.id"),
    db.selectFrom("publication_research_line").select(["publicationId", "researchLineId"]),
    db
      .selectFrom("project")
      .select(["researchLineId", "code", translated("project", locale)("title").as("title")])
      .where("endDate", "is", null)
      .orderBy("startDate", "desc"),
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
