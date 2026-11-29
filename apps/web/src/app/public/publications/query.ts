import { type Paged, pageNumber, paginate } from "@app/shared/utils/paginate";
import type { PublicationKindCode } from "@gmcan/contracts/public";

export const PUBLICATION_KINDS = [
  "journal_article",
  "thesis",
  "conference_paper",
] as const satisfies readonly PublicationKindCode[];
export const PAGE_SIZE = 5;
export const OLDER = "older";
const RECENT_YEARS = 5;

export interface PublicationsQuery {
  type: PublicationKindCode;
  q: string;
  line: number | null;
  year: string | null;
  page: number;
}

export interface RawQuery {
  type?: string;
  q?: string;
  line?: string;
  year?: string;
  page?: string;
}

interface Filterable {
  title: string;
  publishedAt: string;
  kindCode: PublicationKindCode;
  researchLineIds: number[];
  authors?: readonly { name: string }[];
}

export interface PublicationsView<T> extends Paged<T> {
  counts: Record<PublicationKindCode, number>;
  years: string[];
  total: number;
}

function positive(value: string | undefined): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function readQuery(raw: RawQuery): PublicationsQuery {
  const type = PUBLICATION_KINDS.find((kind) => kind === raw.type) ?? PUBLICATION_KINDS[0];
  const year = raw.year === OLDER || /^\d{4}$/.test(raw.year ?? "") ? (raw.year ?? null) : null;
  return { type, q: raw.q?.trim() ?? "", line: positive(raw.line), year, page: pageNumber(raw.page) };
}

export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

const yearOf = (pub: Filterable) => pub.publishedAt.slice(0, 4);

function recentYears(publications: readonly Filterable[]): string[] {
  const distinct = [...new Set(publications.map(yearOf))].toSorted().toReversed();
  const recent = distinct.slice(0, RECENT_YEARS);
  return distinct.length > RECENT_YEARS ? [...recent, OLDER] : recent;
}

function matchesYear(pub: Filterable, year: string | null, years: string[]): boolean {
  if (year === null) return true;
  if (year === OLDER) return !years.includes(yearOf(pub));
  return yearOf(pub) === year;
}

function matchesText(pub: Filterable, needle: string): boolean {
  if (!needle) return true;
  const haystack = [pub.title, ...(pub.authors ?? []).map((author) => author.name)].join(" ");
  return fold(haystack).includes(needle);
}

export function selectPublications<T extends Filterable>(
  publications: readonly T[],
  query: PublicationsQuery,
): PublicationsView<T> {
  const counts = Object.fromEntries(
    PUBLICATION_KINDS.map((kind) => [kind, publications.filter((pub) => pub.kindCode === kind).length]),
  ) as Record<PublicationKindCode, number>;

  const ofKind = publications.filter((pub) => pub.kindCode === query.type);
  const years = recentYears(ofKind);
  const needle = fold(query.q);
  const matches = ofKind.filter(
    (pub) =>
      matchesText(pub, needle) &&
      (query.line === null || pub.researchLineIds.includes(query.line)) &&
      matchesYear(pub, query.year, years),
  );

  return { counts, years, total: matches.length, ...paginate(matches, query.page, PAGE_SIZE) };
}
