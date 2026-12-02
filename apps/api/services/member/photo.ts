import { assetUrl } from "../assets/urls.js";

export function memberFullName(input: { firstName: string; lastName: string; maternalName: string | null }): string {
  return [input.firstName, input.lastName, input.maternalName].filter(Boolean).join(" ").trim();
}

/** A null photoUrl means the member has no photo; the web draws their initials. */
export function withMemberPhoto<Row extends { photoAssetId: number | null }>({ photoAssetId, ...row }: Row) {
  return { ...row, photoUrl: assetUrl(photoAssetId) };
}
