import type { PublicationDisplay } from "@app/public/components/publication-display";
import type { ResearchPublication } from "@gmcan/contracts/public";

import type { PublicationRow } from "./types";

export function publicationRow(publication: PublicationDisplay<ResearchPublication>): PublicationRow {
  const year = publication.publishedAt.slice(0, 4);
  return {
    id: publication.id,
    title: publication.title,
    meta: [year, publication.venue].filter(Boolean).join(" · "),
  };
}
