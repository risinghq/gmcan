import type { AdminPublicationSubtype, PublicationSubtypeWrite } from "@gmcan/contracts/admin";
import type { Locale } from "@gmcan/contracts/locale";
import type { Selectable } from "kysely";

import type { PublicationTable } from "../../db/schema.js";
import { THESIS_KIND_LABELS } from "../../lib/labels.js";

type SubtypeColumns = Pick<
  Selectable<PublicationTable>,
  "id" | "kindCode" | "journalId" | "issue" | "eventId" | "universityId" | "thesisKindCode"
>;

interface VenueNames {
  journalName: string | null;
  eventName: string | null;
  universityName: string | null;
}

/** The table's `publication_kind_columns` check fills the columns of the row's own kind and no others. */
export function toSubtype(row: SubtypeColumns): PublicationSubtypeWrite {
  if (row.kindCode === "journal_article" && row.journalId !== null && row.issue !== null) {
    return { kindCode: row.kindCode, journalArticle: { journalId: row.journalId, issue: row.issue } };
  }
  if (row.kindCode === "conference_paper" && row.eventId !== null) {
    return { kindCode: row.kindCode, conferencePaper: { eventId: row.eventId } };
  }
  if (row.kindCode === "thesis" && row.universityId !== null && row.thesisKindCode !== null) {
    return { kindCode: row.kindCode, thesis: { universityId: row.universityId, thesisKindCode: row.thesisKindCode } };
  }
  throw new Error(`Publication ${row.id} is missing its ${row.kindCode} columns`);
}

export function toAdminSubtype(row: SubtypeColumns & VenueNames, locale: Locale): AdminPublicationSubtype {
  const subtype = toSubtype(row);
  if (subtype.kindCode === "journal_article") {
    return { ...subtype, journalArticle: { ...subtype.journalArticle, journalName: row.journalName ?? "" } };
  }
  if (subtype.kindCode === "conference_paper") {
    return { ...subtype, conferencePaper: { ...subtype.conferencePaper, eventName: row.eventName ?? "" } };
  }
  return {
    ...subtype,
    thesis: {
      ...subtype.thesis,
      universityName: row.universityName ?? "",
      thesisKindName: THESIS_KIND_LABELS[subtype.thesis.thesisKindCode][locale],
    },
  };
}
