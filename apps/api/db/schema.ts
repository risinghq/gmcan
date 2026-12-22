// Written by `bun run schema` from the migrations.

import type { Generated } from "kysely";

export type MethodGlyph = "molecular-dynamics" | "density-functional" | "monte-carlo" | "spin-dynamics";
export type ResearchLineGlyph = "nanoparticles" | "hexagonal" | "magnetism";
export type MemberRoleCode = "administrator" | "researcher" | "visitor";
export type MemberMemberTypeCode =
  | "researcher"
  | "phd_student"
  | "master_student"
  | "undergraduate_student"
  | "collaborator";
export type MemberPrefixCode = "dr" | "dra" | "mg" | "lic" | "bach" | "ing";
export type MemberGenderCode = "male" | "female";
export type AssetAuditAction = "upload" | "replace" | "soft_delete";
export type PublicationKindCode = "journal_article" | "conference_paper" | "thesis";
export type PublicationThesisKindCode = "phd" | "masters" | "undergraduate";
export type ProjectStatusCode = "planned" | "active" | "completed" | "archived";
export type ProjectCurrencyCode = "pen" | "usd";
export type NewsStatusCode = "draft" | "published" | "archived";

export interface AssetTable {
  id: Generated<number>;
  storageKey: string;
  fileName: string | null;
  mimeDetected: string;
  ext: string;
  sizeBytes: number;
  sha256: string;
  createdAt: string;
  deletedAt: string | null;
}

export interface ResearchGroupTable {
  id: Generated<number>;
  slug: string;
  shortName: string;
  fullName: string;
  address: string;
  email: string;
  phone: string;
  headerAssetId: number | null;
  footerAssetId: number | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface AboutTable {
  id: Generated<number>;
  groupId: number;
  photoAssetId: number | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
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

export interface SoftwareTable {
  id: Generated<number>;
  groupId: number;
  moreInfo: string | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface MethodTable {
  id: Generated<number>;
  groupId: number;
  glyph: MethodGlyph | null;
  photoAssetId: number | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface MethodSoftwareTable {
  methodId: number;
  softwareId: number;
}

export interface ResearchLineTable {
  id: Generated<number>;
  groupId: number;
  glyph: ResearchLineGlyph | null;
  photoAssetId: number | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchLineMethodTable {
  researchLineId: number;
  methodId: number;
}

export interface MemberTable {
  id: Generated<number>;
  slug: string;
  dni: string;
  email: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
  maternalName: string | null;
  birthDate: string | null;
  isActive: number;
  roleCode: MemberRoleCode;
  memberTypeCode: MemberMemberTypeCode;
  prefixCode: MemberPrefixCode | null;
  genderCode: MemberGenderCode | null;
  photoAssetId: number | null;
  translations: string;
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

export interface AssetAuditTable {
  id: Generated<number>;
  assetId: number | null;
  action: AssetAuditAction;
  actorId: number | null;
  reason: string | null;
  createdAt: string;
}

export interface JournalTable {
  id: Generated<number>;
  name: string;
}

export interface UniversityTable {
  id: Generated<number>;
  translations: string;
}

export interface EventTable {
  id: Generated<number>;
  translations: string;
}

export interface PublicationTable {
  id: Generated<number>;
  kindCode: PublicationKindCode;
  publishedAt: string;
  doi: string | null;
  url: string | null;
  fileAssetId: number | null;
  journalId: number | null;
  issue: number | null;
  eventId: number | null;
  universityId: number | null;
  thesisKindCode: PublicationThesisKindCode | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface PublicationAuthorTable {
  publicationId: number;
  authorOrder: number;
  memberId: number | null;
  externalName: string | null;
}

export interface PublicationResearchLineTable {
  publicationId: number;
  researchLineId: number;
}

export interface FundingSourceTable {
  id: Generated<number>;
  name: string;
}

export interface ProjectTable {
  id: Generated<number>;
  code: string;
  statusCode: ProjectStatusCode;
  startDate: string;
  endDate: string | null;
  researchLineId: number;
  fundingSourceId: number | null;
  fundedAmountMinor: Generated<number>;
  currencyCode: ProjectCurrencyCode;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMemberTable {
  projectId: number;
  memberId: number;
}

export interface NewsKindTable {
  id: Generated<number>;
  translations: string;
}

export interface NewsTable {
  id: Generated<number>;
  slug: string;
  statusCode: NewsStatusCode;
  publishedAt: string;
  authorId: number;
  newsKindId: number;
  photoAssetId: number | null;
  translations: string;
  createdAt: string;
  updatedAt: string;
}

export interface AnalyticsTable {
  id: number;
  cloudflare: string | null;
  google: string | null;
  clarity: string | null;
}

export interface SiteStateTable {
  id: number;
  contentVersion: string;
}

export interface VisitorCallsTable {
  route: string;
  visitor: string;
  calls: number;
  expiresAt: string;
}

export interface EmailSettingsTable {
  id: number;
  applicationRecipient: string;
}

export interface Database {
  asset: AssetTable;
  research_group: ResearchGroupTable;
  about: AboutTable;
  equipment: EquipmentTable;
  software: SoftwareTable;
  method: MethodTable;
  method_software: MethodSoftwareTable;
  research_line: ResearchLineTable;
  research_line_method: ResearchLineMethodTable;
  member: MemberTable;
  session: SessionTable;
  password_reset: PasswordResetTable;
  passkey: PasskeyTable;
  passkey_challenge: PasskeyChallengeTable;
  asset_audit: AssetAuditTable;
  journal: JournalTable;
  university: UniversityTable;
  event: EventTable;
  publication: PublicationTable;
  publication_author: PublicationAuthorTable;
  publication_research_line: PublicationResearchLineTable;
  funding_source: FundingSourceTable;
  project: ProjectTable;
  project_member: ProjectMemberTable;
  news_kind: NewsKindTable;
  news: NewsTable;
  analytics: AnalyticsTable;
  site_state: SiteStateTable;
  visitor_calls: VisitorCallsTable;
  email_settings: EmailSettingsTable;
}
