import type { PublicGroup } from "@gmcan/contracts/public";

export function createGroup(): PublicGroup {
  return {
    id: 0,
    summary: "",
    address: "",
    email: "",
    phone: "",
    name: "",
    fullName: "",
    assets: { facilities: null, header: null, footer: null },
    facilities: "",
    futureWork: "",
    publicationsSection: "",
    projectsSection: "",
    createdAt: "",
    updatedAt: "",
  };
}
