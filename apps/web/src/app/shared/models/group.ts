import type { PublicGroup } from "@gmcan/contracts/public";

export function createGroup(): PublicGroup {
  return {
    id: 0,
    summary: "",
    address: null,
    email: null,
    phone: null,
    name: "",
    fullName: "",
    assets: { facilities: null, header: null, footer: null },
    facilities: null,
    futureWork: null,
    publicationsSection: null,
    projectsSection: null,
    createdAt: "",
    updatedAt: "",
  };
}
