import { z } from "zod";

export const AssetLinksSchema = z.object({
  inline: z.string(),
  download: z.string(),
});

/** The URL key of a news item or member: lowercase ASCII words joined by single dashes. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SlugParamSchema = z.object({ slug: z.string().regex(SLUG_PATTERN) });
export const IdParamSchema = z.object({ id: z.coerce.number().int().positive() });
export const GroupIdParamSchema = z.object({ groupId: z.coerce.number().int().positive() });

export const NewsKindCodeSchema = z.enum(["general", "research", "event"]);
export const NewsStatusCodeSchema = z.enum(["draft", "published", "archived"]);
export const PublicationKindCodeSchema = z.enum(["journal_article", "conference_paper", "thesis"]);
export const ThesisKindCodeSchema = z.enum(["phd", "masters"]);
export const ProjectStatusCodeSchema = z.enum(["planned", "active", "completed", "archived"]);
export const CurrencyCodeSchema = z.enum(["pen", "usd"]);
export const FundingSourceCodeSchema = z.enum(["vrip", "none"]);
export const RoleCodeSchema = z.enum(["administrator", "researcher", "visitor"]);
export const MemberTypeCodeSchema = z.enum([
  "researcher",
  "phd_student",
  "master_student",
  "undergraduate_student",
  "collaborator",
]);
export const PrefixCodeSchema = z.enum(["dr", "dra", "mg", "lic", "bach", "ing"]);
export const GenderCodeSchema = z.enum(["male", "female"]);

/** Stored text: trimmed and never blank. An absent optional value is null, never "". */
export const TextSchema = z.string().trim().min(1);
/** A `YYYY-MM-DD` calendar date. */
export const DateSchema = z.iso.date();
/** A bare DOI such as `10.1016/j.jmmm.2018.08.072`, without the resolver prefix. */
export const DoiSchema = z
  .string()
  .trim()
  .regex(/^10\.\d{4,9}\/\S+$/);
export const LinkSchema = z.httpUrl();
export const PASSWORD_MIN_LENGTH = 8;
/** A password being set. The upper bound caps the scrypt input. */
export const PasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(256);

/** The body of every write that returns nothing else. */
export const OkStatusSchema = z.object({ status: z.literal(1) });
/** A response with no body. */
export const NoContentSchema = z.void();
export const CreatedSchema = z.object({ id: z.number().int().positive() });
export const ContentVersionSchema = z.object({ version: z.string().min(1) });

export type OkStatus = z.infer<typeof OkStatusSchema>;
export type Created = z.infer<typeof CreatedSchema>;
export type ContentVersion = z.infer<typeof ContentVersionSchema>;
export type AssetLinks = z.infer<typeof AssetLinksSchema>;
export type NewsKindCode = z.infer<typeof NewsKindCodeSchema>;
export type NewsStatusCode = z.infer<typeof NewsStatusCodeSchema>;
export type PublicationKindCode = z.infer<typeof PublicationKindCodeSchema>;
export type ThesisKindCode = z.infer<typeof ThesisKindCodeSchema>;
export type ProjectStatusCode = z.infer<typeof ProjectStatusCodeSchema>;
export type CurrencyCode = z.infer<typeof CurrencyCodeSchema>;
export type FundingSourceCode = z.infer<typeof FundingSourceCodeSchema>;
export type RoleCode = z.infer<typeof RoleCodeSchema>;
export type MemberTypeCode = z.infer<typeof MemberTypeCodeSchema>;
export type PrefixCode = z.infer<typeof PrefixCodeSchema>;
export type GenderCode = z.infer<typeof GenderCodeSchema>;
