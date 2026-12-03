import type { AssetOwnerType, AssetTarget } from "@gmcan/contracts/admin";

export type OwnerType = AssetOwnerType;

export type AssetWriteRequest = AssetTarget & { file: File; actorId: number | null };

export type AssetLinks = {
  inline: string;
  download: string;
};

export type LiveAsset = { key: string; downloadName: string };

export type AssetDeleteRequest = AssetTarget & { actorId: number | null };
