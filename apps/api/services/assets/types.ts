import type { AssetOwnerType, AssetTarget } from "@gmcan/contracts/admin";

export type OwnerType = AssetOwnerType;

/** A file sent for a slot, and the member who sent it. */
export type SlotFile = { file: File; actorId: number | null };

export type AssetWriteRequest = AssetTarget & SlotFile;

export type AssetLinks = {
  inline: string;
  download: string;
};

export type OpenAsset = { object: R2ObjectBody; downloadName: string };

export type AssetDeleteRequest = AssetTarget & { actorId: number | null };
