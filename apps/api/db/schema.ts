// Written by `bun run schema` from the migrations.

import type { Generated } from "kysely";

export type GenderCode = "male" | "female";
export type RoleCode = "administrator" | "researcher" | "visitor";
export type MemberTypeCode = "researcher" | "phd_student" | "master_student" | "undergraduate_student" | "collaborator";
export type PublicationKindCode = "journal_article" | "conference_paper" | "thesis";
export type NewsKindCode = "general" | "research" | "event";
export type CurrencyCode = "pen" | "usd";
export type FundingSourceCode = "vrip" | "none";
export type PrefixCode = "dr" | "dra" | "mg" | "lic" | "bach" | "ing";
export type ResearchLineGlyph = "nanoparticles" | "hexagonal" | "magnetism";
export type MethodGlyph = "molecular-dynamics" | "density-functional" | "monte-carlo" | "spin-dynamics";
export type NewsStatusCode = "draft" | "published" | "archived";
export type ProjectStatusCode = "planned" | "active" | "completed" | "archived";
export type AssetAuditAction = "upload" | "replace" | "soft_delete";
export type ThesisKindCode = "phd" | "masters" | "undergraduate";

export interface LocaleTable {
  code: string;
}

export interface GenderTable {
  code: GenderCode;
  name: string;
}

export interface RoleTable {
  code: RoleCode;
  name: string;
}

export interface MemberTypeTable {
  code: MemberTypeCode;
}

export interface PublicationKindTable {
  code: PublicationKindCode;
}

export interface NewsKindTable {
  code: NewsKindCode;
}

export interface CurrencyTable {
  code: CurrencyCode;
  symbol: string;
}

export interface FundingSourceTable {
  code: FundingSourceCode;
  name: string;
}

export interface JournalTable {
  id: Generated<number>;
  name: string;
}

export interface UniversityTable {
  id: Generated<number>;
}

export interface EventTable {
  id: Generated<number>;
}

export interface ResearchGroupTable {
  id: Generated<number>;
  slug: string;
  shortName: string;
  fullName: string;
  headerAssetId: number | null;
  footerAssetId: number | null;
  createdAt: string;
  updatedAt: string;
  address: string;
  email: string;
  phone: string;
}

export interface SiteStateTable {
  id: number;
  contentVersion: string;
}

export interface PrefixTable {
  code: PrefixCode;
  label: string;
}

export interface MemberTypeTranslationTable {
  memberTypeCode: MemberTypeCode;
  locale: string;
  name: string;
  nameSingular: string;
}

export interface PublicationKindTranslationTable {
  publicationKindCode: PublicationKindCode;
  locale: string;
  name: string;
}

export interface ThesisKindTranslationTable {
  thesisKindCode: ThesisKindCode;
  locale: string;
  name: string;
}

export interface NewsKindTranslationTable {
  newsKindCode: NewsKindCode;
  locale: string;
  name: string;
}

export interface UniversityTranslationTable {
  universityId: number;
  locale: string;
  name: string;
}

export interface MemberTable {
  id: Generated<number>;
  dni: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  maternalName: string | null;
  birthDate: string | null;
  isActive: number;
  roleCode: RoleCode;
  memberTypeCode: MemberTypeCode;
  prefixCode: PrefixCode | null;
  genderCode: GenderCode | null;
  photoAssetId: number | null;
  createdAt: string;
  updatedAt: string;
  slug: string;
}

export interface ResearchLineTable {
  id: Generated<number>;
  groupId: number;
  photoAssetId: number | null;
  createdAt: string;
  updatedAt: string;
  glyph: ResearchLineGlyph | null;
}

export interface MethodTable {
  id: Generated<number>;
  groupId: number;
  photoAssetId: number | null;
  createdAt: string;
  updatedAt: string;
  glyph: MethodGlyph | null;
}

export interface SoftwareTable {
  id: Generated<number>;
  groupId: number;
  moreInfo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AboutTable {
  id: Generated<number>;
  groupId: number;
  photoAssetId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicationTable {
  id: Generated<number>;
  kindCode: PublicationKindCode;
  doi: string | null;
  publishedAt: string;
  fileAssetId: number | null;
  createdAt: string;
  updatedAt: string;
  url: string | null;
}

export interface EventTranslationTable {
  eventId: number;
  locale: string;
  name: string;
  city: string;
  country: string;
}

export interface ResearchGroupTranslationTable {
  groupId: number;
  locale: string;
  summary: string;
  facilities: string;
  publicationsSection: string;
  projectsSection: string;
}

export interface EquipmentTable {
  id: Generated<number>;
  groupId: number;
  name: string;
  cpu: string;
  gpu: string | null;
  ram: string;
  storage: string;
  createdAt: string;
  updatedAt: string;
}

export interface SessionTable {
  id: string;
  memberId: number;
  expiresAt: string;
  lastActiveAt: string;
}

export interface PasswordResetTable {
  tokenHash: string;
  memberId: number;
  expiresAt: string;
}

export interface NewsTable {
  id: Generated<number>;
  statusCode: NewsStatusCode;
  publishedAt: string;
  authorId: number;
  newsKindCode: NewsKindCode;
  photoAssetId: number | null;
  createdAt: string;
  updatedAt: string;
  slug: string;
}

export interface ConferencePaperTable {
  publicationId: number;
  eventId: number;
}

export interface ThesisTable {
  publicationId: number;
  universityId: number;
  thesisKindCode: ThesisKindCode;
}

export interface PublicationAuthorTable {
  publicationId: number;
  authorOrder: number;
  memberId: number | null;
  externalName: string | null;
}

export interface ProjectTable {
  id: Generated<number>;
  code: string;
  fundedAmountMinor: Generated<number>;
  statusCode: ProjectStatusCode;
  startDate: string;
  endDate: string | null;
  researchLineId: number;
  currencyCode: CurrencyCode;
  fundingSourceCode: FundingSourceCode;
  createdAt: string;
  updatedAt: string;
}

export interface MemberGroupTable {
  memberId: number;
  groupId: number;
  createdAt: string;
  updatedAt: string;
}

export interface AssetTable {
  id: Generated<number>;
  storageKey: string;
  mimeDetected: string;
  ext: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
  deletedAt: string | null;
  fileName: string | null;
}

export interface AboutTranslationTable {
  aboutId: number;
  locale: string;
  lead: string;
  description: string;
  photoCaption: string;
  objectives: string;
  servicesLead: string;
  services: string;
}

export interface MemberTranslationTable {
  memberId: number;
  locale: string;
  bio: string;
}

export interface ResearchLineTranslationTable {
  researchLineId: number;
  locale: string;
  name: string;
  description: string;
  systems: string;
  thesisTopics: string;
}

export interface MethodTranslationTable {
  methodId: number;
  locale: string;
  name: string;
  summary: string;
  description: string;
}

export interface SoftwareTranslationTable {
  softwareId: number;
  locale: string;
  name: string;
  description: string;
}

export interface PublicationTranslationTable {
  publicationId: number;
  locale: string;
  title: string;
  abstract: string;
}

export interface JournalArticleTable {
  publicationId: number;
  journalId: number;
  issue: number;
}

export interface ProjectTranslationTable {
  projectId: number;
  locale: string;
  title: string;
  description: string;
}

export interface ProjectMemberTable {
  projectId: number;
  memberId: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchLineMethodTable {
  researchLineId: number;
  methodId: number;
}

export interface MethodSoftwareTable {
  methodId: number;
  softwareId: number;
}

export interface PublicationResearchLineTable {
  publicationId: number;
  researchLineId: number;
}

export interface AssetAuditTable {
  id: Generated<number>;
  assetId: number | null;
  action: AssetAuditAction;
  actorId: number | null;
  reason: string | null;
  createdAt: string;
}

export interface PasskeyTable {
  id: string;
  memberId: number;
  publicKey: string;
  counter: number;
  transports: string;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface PasskeyChallengeTable {
  id: string;
  challenge: string;
  memberId: number | null;
  expiresAt: string;
}

export interface ThesisKindTable {
  code: ThesisKindCode;
}

export interface NewsTranslationTable {
  newsId: number;
  locale: string;
  title: string;
  summary: string;
  body: string;
  bodyText: string;
}

export interface AnalyticsTable {
  id: number;
  cloudflare: string | null;
  google: string | null;
  clarity: string | null;
}

export interface Database {
  locale: LocaleTable;
  gender: GenderTable;
  role: RoleTable;
  member_type: MemberTypeTable;
  publication_kind: PublicationKindTable;
  news_kind: NewsKindTable;
  currency: CurrencyTable;
  funding_source: FundingSourceTable;
  journal: JournalTable;
  university: UniversityTable;
  event: EventTable;
  research_group: ResearchGroupTable;
  site_state: SiteStateTable;
  prefix: PrefixTable;
  member_type_translation: MemberTypeTranslationTable;
  publication_kind_translation: PublicationKindTranslationTable;
  thesis_kind_translation: ThesisKindTranslationTable;
  news_kind_translation: NewsKindTranslationTable;
  university_translation: UniversityTranslationTable;
  member: MemberTable;
  research_line: ResearchLineTable;
  method: MethodTable;
  software: SoftwareTable;
  about: AboutTable;
  publication: PublicationTable;
  event_translation: EventTranslationTable;
  research_group_translation: ResearchGroupTranslationTable;
  equipment: EquipmentTable;
  session: SessionTable;
  password_reset: PasswordResetTable;
  news: NewsTable;
  conference_paper: ConferencePaperTable;
  thesis: ThesisTable;
  publication_author: PublicationAuthorTable;
  project: ProjectTable;
  member_group: MemberGroupTable;
  asset: AssetTable;
  about_translation: AboutTranslationTable;
  member_translation: MemberTranslationTable;
  research_line_translation: ResearchLineTranslationTable;
  method_translation: MethodTranslationTable;
  software_translation: SoftwareTranslationTable;
  publication_translation: PublicationTranslationTable;
  journal_article: JournalArticleTable;
  project_translation: ProjectTranslationTable;
  project_member: ProjectMemberTable;
  research_line_method: ResearchLineMethodTable;
  method_software: MethodSoftwareTable;
  publication_research_line: PublicationResearchLineTable;
  asset_audit: AssetAuditTable;
  passkey: PasskeyTable;
  passkey_challenge: PasskeyChallengeTable;
  thesis_kind: ThesisKindTable;
  news_translation: NewsTranslationTable;
  analytics: AnalyticsTable;
}
