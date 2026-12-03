export function memberFullName(member: {
  firstName: string | null;
  lastName: string | null;
  maternalName: string | null;
}): string {
  return [member.firstName, member.lastName, member.maternalName].filter(Boolean).join(" ");
}
