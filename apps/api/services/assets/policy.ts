import type { AssetOwnerType, AssetSlot } from "@gmcan/contracts/admin";

import type { Database } from "../../db/schema.js";

type FileKind = "image" | "brandImage" | "document";

type SlotPolicy<T extends AssetOwnerType> = {
  [S in AssetSlot<T>]: { column: keyof Database[T] & `${string}AssetId`; kind: FileKind };
};

/** The owner column that holds each slot's current asset, and the file kind the slot accepts. */
export const SLOTS: { [T in AssetOwnerType]: SlotPolicy<T> } = {
  member: { photo: { column: "photoAssetId", kind: "image" } },
  news: { photo: { column: "photoAssetId", kind: "image" } },
  method: { photo: { column: "photoAssetId", kind: "image" } },
  research_line: { photo: { column: "photoAssetId", kind: "image" } },
  publication: { file: { column: "fileAssetId", kind: "document" } },
  research_group: {
    facilities: { column: "facilitiesAssetId", kind: "image" },
    header: { column: "headerAssetId", kind: "brandImage" },
    footer: { column: "footerAssetId", kind: "brandImage" },
  },
  about: { photo: { column: "photoAssetId", kind: "image" } },
};

export function slotPolicy(ownerType: AssetOwnerType, slot: string): { column: string; kind: FileKind } | undefined {
  const slots: Record<string, { column: string; kind: FileKind }> = SLOTS[ownerType];
  return Object.hasOwn(slots, slot) ? slots[slot] : undefined;
}
