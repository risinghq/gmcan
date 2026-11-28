export type Role = "administrator" | "researcher" | "visitor";

export type { Permission } from "@gmcan/contracts/admin";

export interface Actor {
  id: number;
  roleCode: Role;
  role: Role;
  isActive: number;
}
