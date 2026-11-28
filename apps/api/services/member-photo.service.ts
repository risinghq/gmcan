import type { Locale } from "../lib/public-locale.js";
import { assetUrl } from "./assets/urls.js";

/** A null photoUrl means the member has no photo; the web draws their initials. */
export type MemberPhotoView = {
  photoUrl: string | null;
  photoAlt: string;
};

export function memberFullName(input: { firstName: string; lastName: string; maternalName: string | null }): string {
  return [input.firstName, input.lastName, input.maternalName].filter(Boolean).join(" ").trim();
}

export function withMemberPhoto<
  Row extends { firstName: string; lastName: string; maternalName: string | null; photoAssetId: number | null },
>({ photoAssetId, ...row }: Row, locale: Locale) {
  return { ...row, ...memberPhotoView({ photoAssetId, fullName: memberFullName(row), locale }) };
}

export function memberPhotoView(input: {
  photoAssetId: number | null;
  fullName: string;
  locale: Locale;
}): MemberPhotoView {
  const label = input.locale === "es" ? "Foto de perfil" : "Profile photo";
  const connector = input.locale === "es" ? "de" : "of";
  return {
    photoUrl: assetUrl(input.photoAssetId),
    photoAlt: input.fullName ? `${label} ${connector} ${input.fullName}` : label,
  };
}
