import fs from "node:fs";
import path from "node:path";

import type { Locale } from "@gmcan/contracts/locale";
import type {
  AboutContent,
  CurrencyCode,
  LineGlyph,
  MemberTypeCode,
  MethodGlyph,
  NewsStatusCode,
  PrefixCode,
  ProjectStatusCode,
  RoleCode,
  ThesisKindCode,
} from "@gmcan/contracts/public";

const DATA_ROOT = path.resolve(process.cwd(), "db/seed/data");

type Localized<T> = Record<Locale, T>;

export interface SeedGroup {
  id: number;
  slug: string;
  shortName: string;
  fullName: string;
  address: string;
  email: string;
  phone: string;
  translations: Localized<{
    summary: string;
    facilities: string;
    publicationsSection: string;
    projectsSection: string;
  }>;
  assets: Record<"header" | "footer", string>;
}

export interface SeedResearchLine {
  id: number;
  methodIds: number[];
  translations: Localized<{ name: string; description: string; systems: string; thesisTopics: string[] }>;
  photo: string | null;
  glyph: LineGlyph | null;
}

export interface SeedMethod {
  id: number;
  softwareIds: number[];
  translations: Localized<{ name: string; summary: string; description: string }>;
  photo: string | null;
  glyph: MethodGlyph | null;
}

export interface SeedSoftware {
  id: number;
  moreInfo: string | null;
  translations: Localized<{ name: string; description: string }>;
}

export interface SeedEquipment {
  id: number;
  name: string;
  cpu: string;
  gpu: string | null;
  ram: string;
  storage: string;
}

export interface SeedAbout {
  id: number;
  translations: Localized<AboutContent>;
  photo: string | null;
}

export interface SeedMember {
  email: string;
  firstName: string;
  lastName: string;
  maternalName: string | null;
  isActive: boolean;
  roleCode: RoleCode;
  memberTypeCode: MemberTypeCode;
  prefixCode: PrefixCode | null;
  bio: Localized<string>;
  photo: string | null;
}

export interface SeedNewsKind {
  id: number;
  name: Localized<string>;
}

export interface SeedNews {
  id: number;
  statusCode: NewsStatusCode;
  publishedAt: string;
  authorEmail: string;
  newsKindId: number;
  translations: Localized<{ title: string; summary: string; body: string }>;
  photo: string | null;
}

export interface SeedJournal {
  id: number;
  name: string;
}

export interface SeedFundingSource {
  id: number;
  name: string;
}

export interface SeedUniversity {
  id: number;
  name: Localized<string>;
}

export interface SeedEvent {
  id: number;
  translations: Localized<{ name: string; city: string; country: string }>;
}

export interface SeedProject {
  id: number;
  code: string;
  fundedAmountMinor: number;
  statusCode: ProjectStatusCode;
  startDate: string;
  endDate: string | null;
  researchLineId: number;
  currencyCode: CurrencyCode;
  fundingSourceId: number | null;
  memberEmails: string[];
  translations: Localized<{ title: string; description: string }>;
}

export type SeedAuthor = { email: string } | { name: string };

interface SeedPublicationBase {
  id: number;
  doi: string | null;
  url?: string;
  publishedAt: string;
  researchLineIds: number[];
  translations: Localized<{ title: string; abstract: string }>;
  authors: SeedAuthor[];
  file: string | null;
}

export type SeedPublication = SeedPublicationBase &
  (
    | { kindCode: "journal_article"; journalId: number; issue: number }
    | { kindCode: "conference_paper"; eventId: number }
    | { kindCode: "thesis"; universityId: number; thesisKindCode: ThesisKindCode }
  );

function read<T>(name: string): T {
  return JSON.parse(fs.readFileSync(path.join(DATA_ROOT, `${name}.json`), "utf8")) as T;
}

export const seedData = {
  group: read<SeedGroup>("group"),
  researchLines: read<SeedResearchLine[]>("research-lines"),
  methods: read<SeedMethod[]>("methods"),
  software: read<SeedSoftware[]>("software"),
  equipment: read<SeedEquipment[]>("equipment"),
  about: read<SeedAbout>("about"),
  members: read<SeedMember[]>("members"),
  newsKinds: read<SeedNewsKind[]>("news-kinds"),
  news: read<SeedNews[]>("news"),
  journals: read<SeedJournal[]>("journals"),
  fundingSources: read<SeedFundingSource[]>("funding-sources"),
  universities: read<SeedUniversity[]>("universities"),
  events: read<SeedEvent[]>("events"),
  projects: read<SeedProject[]>("projects"),
  publications: read<SeedPublication[]>("publications"),
};
