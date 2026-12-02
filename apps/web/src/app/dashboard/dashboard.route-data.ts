import type { Derive } from "@app/shared/routing/derived-data";
import { personName } from "@app/shared/utils/person-name";
import type { AdminMember, AdminNews, AdminProject, AdminPublication } from "@gmcan/contracts/admin";

export type ToolbarBadge = {
  label: string;
  tone: "published" | "draft";
};

export const newsToolbarBadge: Derive<ToolbarBadge> = (data) =>
  (data["item"] as AdminNews).statusCode === "published"
    ? { label: "Noticia Publicada", tone: "published" }
    : { label: "Borrador", tone: "draft" };

export const memberEditTitle: Derive<string> = (data) => `Miembros - ${personName(data["item"] as AdminMember)}`;

export const projectEditTitle: Derive<string> = (data) =>
  `Proyectos - ${(data["item"] as AdminProject).translations["es"]?.title ?? ""}`;

export function publicationEditTitle(section: string): Derive<string> {
  return (data) => `${section} - ${(data["item"] as AdminPublication).translations["es"]?.title ?? ""}`;
}
