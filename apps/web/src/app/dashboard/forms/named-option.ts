import { primaryName } from "@app/dashboard/forms/locale-form";
import type { AuthorCandidate } from "@gmcan/contracts/admin";
import type { Translations } from "@gmcan/contracts/locale";

export interface NamedOption {
  id: number;
  name: string;
}

export interface MemberOption extends NamedOption {
  photoUrl: string | null;
}

export function toMemberOptions(candidates: readonly AuthorCandidate[]): MemberOption[] {
  return candidates
    .flatMap((candidate) =>
      candidate.kind === "registered"
        ? [{ id: candidate.memberId, name: candidate.name, photoUrl: candidate.photoUrl }]
        : [],
    )
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

export function toOptions(
  rows: readonly { id: number; translations: Translations<{ name: string }> }[],
): NamedOption[] {
  return rows.map(({ id, translations }) => ({ id, name: primaryName(translations) }));
}
