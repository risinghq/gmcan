import type { AdminPublication, PublicationWrite } from "@gmcan/contracts/admin";

import { forbidden, notFound } from "../lib/errors/app-error.js";

type Byline = PublicationWrite["authors"];

function isAuthor(authors: Byline, memberId: number): boolean {
  return authors.some((author) => author.kind === "registered" && author.memberId === memberId);
}

/** The main author is the first of the byline. */
function isMainAuthor(authors: Byline, memberId: number): boolean {
  const [main] = authors.toSorted((a, b) => a.authorOrder - b.authorOrder);
  return main?.kind === "registered" && main.memberId === memberId;
}

/** Any author may open the record. To anyone else it does not exist. */
export function assertOwnRead(stored: AdminPublication, memberId: number): void {
  if (!isAuthor(stored.authors, memberId)) throw notFound();
}

/** A member adds their own theses. Articles and abstracts are added with `publications.write`. */
export function assertOwnCreate(body: PublicationWrite, memberId: number): void {
  if (body.subtype.kindCode !== "thesis") throw forbidden("Only a thesis can be added");
  if (!isMainAuthor(body.authors, memberId)) throw forbidden("The main author must be you");
}

/** The main author edits the record, but cannot hand it over or turn it into another kind. */
export function assertOwnUpdate(stored: AdminPublication, body: PublicationWrite, memberId: number): void {
  assertOwnRead(stored, memberId);
  if (!isMainAuthor(stored.authors, memberId)) throw forbidden("Only the main author can edit it");
  if (!isMainAuthor(body.authors, memberId)) throw forbidden("The main author must be you");
  if (body.subtype.kindCode !== stored.subtype.kindCode) throw forbidden("The kind cannot change");
}
