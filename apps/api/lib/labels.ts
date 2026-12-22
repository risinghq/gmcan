import type { Locale, Translations } from "@gmcan/contracts/locale";
import type {
  CurrencyCode,
  FundingSourceCode,
  GenderCode,
  MemberTypeCode,
  NewsKindCode,
  PrefixCode,
  PublicationKindCode,
  RoleCode,
  ThesisKindCode,
} from "@gmcan/contracts/public";

// The names of the fixed codes. The database stores only the code, and its checks list the codes it accepts.

export const MEMBER_TYPE_LABELS: Record<MemberTypeCode, Translations<{ name: string; nameSingular: string }>> = {
  researcher: {
    es: { name: "Investigadores", nameSingular: "Investigador" },
    en: { name: "Researchers", nameSingular: "Researcher" },
  },
  phd_student: {
    es: { name: "Estudiantes de doctorado", nameSingular: "Estudiante de doctorado" },
    en: { name: "PhD Students", nameSingular: "PhD Student" },
  },
  master_student: {
    es: { name: "Estudiantes de maestría", nameSingular: "Estudiante de maestría" },
    en: { name: "Master Students", nameSingular: "Master Student" },
  },
  undergraduate_student: {
    es: { name: "Estudiantes de pregrado", nameSingular: "Estudiante de pregrado" },
    en: { name: "Undergraduate Students", nameSingular: "Undergraduate Student" },
  },
  collaborator: {
    es: { name: "Colaboradores", nameSingular: "Colaborador" },
    en: { name: "Collaborators", nameSingular: "Collaborator" },
  },
};

export const PUBLICATION_KIND_LABELS: Record<PublicationKindCode, Translations<string>> = {
  journal_article: { es: "Artículo de revista", en: "Journal Article" },
  conference_paper: { es: "Artículo de conferencia", en: "Conference Paper" },
  thesis: { es: "Tesis", en: "Thesis" },
};

export const THESIS_KIND_LABELS: Record<ThesisKindCode, Translations<string>> = {
  phd: { es: "Doctorado", en: "PhD" },
  masters: { es: "Maestría", en: "Master's" },
  undergraduate: { es: "Pregrado", en: "Undergraduate" },
};

export const NEWS_KIND_LABELS: Record<NewsKindCode, Translations<string>> = {
  general: { es: "General", en: "General" },
  research: { es: "Investigación", en: "Research" },
  event: { es: "Evento", en: "Event" },
};

export const FUNDING_SOURCE_LABELS: Record<FundingSourceCode, string> = { vrip: "VRIP", none: "Sin fuente" };

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = { pen: "S/", usd: "$" };

export const ROLE_LABELS: Record<RoleCode, string> = {
  administrator: "Administrator",
  researcher: "Researcher",
  visitor: "Visitor",
};

export const GENDER_LABELS: Record<GenderCode, string> = { male: "Male", female: "Female" };

export const PREFIX_LABELS: Record<PrefixCode, string> = {
  dr: "Dr.",
  dra: "Dra.",
  mg: "Mg.",
  lic: "Lic.",
  bach: "Bach.",
  ing: "Ing.",
};

/** The entries of a label table, in the order of its declaration. */
export function labelEntries<Code extends string, Label>(labels: Record<Code, Label>): [Code, Label][] {
  return Object.entries(labels) as [Code, Label][];
}

/** The codes and names that a select shows in one locale. */
export function localizedOptions<Code extends string>(labels: Record<Code, Translations<string>>, locale: Locale) {
  return labelEntries(labels).map(([code, names]) => ({ code, name: names[locale] }));
}
