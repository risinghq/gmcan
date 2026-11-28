import { getBackendUrl } from "../../config.js";
import type { AssetLinks } from "./types.js";

export function assetUrl(assetId: number | null): string | null {
  return assetId === null ? null : `${getBackendUrl()}/api/assets/${assetId}`;
}

export function assetLinks(assetId: number | null): AssetLinks | null {
  const inline = assetUrl(assetId);
  return inline === null ? null : { inline, download: `${inline}/download` };
}
