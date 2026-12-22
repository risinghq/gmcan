import type { LookupData, PublicMemberProfile } from "@gmcan/contracts/public";

type ResearchLine = LookupData["researchLines"][number];

/** The lines a member's projects and publications belong to, most frequent first. */
export function memberLines(
  profile: Pick<PublicMemberProfile, "projects" | "publications">,
  lines: readonly ResearchLine[],
): ResearchLine[] {
  const ids = [
    ...profile.projects.map((project) => project.researchLineId),
    ...profile.publications.flatMap((publication) => publication.researchLineIds),
  ];
  const count = (line: ResearchLine) => ids.filter((id) => id === line.id).length;
  return lines.filter((line) => count(line) > 0).toSorted((a, b) => count(b) - count(a));
}
