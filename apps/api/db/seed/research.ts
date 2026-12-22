import { db } from "../client.js";
import { seedData } from "./data.js";
import { today } from "./rows.js";

export async function seedResearchGroup() {
  const group = seedData.group;
  await db
    .insertInto("research_group")
    .values({
      id: group.id,
      slug: group.slug,
      shortName: group.shortName,
      fullName: group.fullName,
      address: group.address,
      email: group.email,
      phone: group.phone,
      translations: JSON.stringify(group.translations),
      createdAt: today,
      updatedAt: today,
    })
    .onConflict((oc) => oc.doNothing())
    .execute();
}

function topicRows<Glyph>(topics: { id: number; glyph: Glyph | null; translations: unknown }[]) {
  return topics.map((topic) => ({
    id: topic.id,
    groupId: seedData.group.id,
    glyph: topic.glyph,
    translations: JSON.stringify(topic.translations),
    createdAt: today,
    updatedAt: today,
  }));
}

export async function seedResearchLines() {
  await db
    .insertInto("research_line")
    .values(topicRows(seedData.researchLines))
    .onConflict((oc) => oc.doNothing())
    .execute();
}

export async function seedMethods() {
  await db
    .insertInto("method")
    .values(topicRows(seedData.methods))
    .onConflict((oc) => oc.doNothing())
    .execute();
}

export async function seedResearchLinks() {
  const lineMethods = seedData.researchLines.flatMap((line) =>
    line.methodIds.map((methodId) => ({ researchLineId: line.id, methodId })),
  );
  const methodSoftware = seedData.methods.flatMap((method) =>
    method.softwareIds.map((softwareId) => ({ methodId: method.id, softwareId })),
  );
  const publicationLines = seedData.publications.flatMap((publication) =>
    publication.researchLineIds.map((researchLineId) => ({ publicationId: publication.id, researchLineId })),
  );

  await db
    .insertInto("research_line_method")
    .values(lineMethods)
    .onConflict((oc) => oc.doNothing())
    .execute();
  await db
    .insertInto("method_software")
    .values(methodSoftware)
    .onConflict((oc) => oc.doNothing())
    .execute();
  await db
    .insertInto("publication_research_line")
    .values(publicationLines)
    .onConflict((oc) => oc.doNothing())
    .execute();
}
