import { LIST } from "../paths";

export const MEMBER_STATUSES = ["active", "former"] as const;

export type MemberStatus = (typeof MEMBER_STATUSES)[number];

export function memberStatus(raw?: string): MemberStatus {
  return raw === "former" ? "former" : "active";
}

export function memberStatusOf(isActive: number): MemberStatus {
  return isActive ? "active" : "former";
}

export function memberListUrl(status: MemberStatus): string {
  return status === "former" ? `${LIST.members}?status=former` : LIST.members;
}
