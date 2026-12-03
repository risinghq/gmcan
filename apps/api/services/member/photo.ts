import { assetUrl } from "../assets/urls.js";

/** A null photoUrl means the member has no photo; the web draws their initials. */
export function withMemberPhoto<Row extends { photoAssetId: number | null }>({ photoAssetId, ...row }: Row) {
  return { ...row, photoUrl: assetUrl(photoAssetId) };
}
