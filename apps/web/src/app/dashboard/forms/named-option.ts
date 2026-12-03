import { primaryName } from "@app/dashboard/forms/locale-form";
import type { Translations } from "@gmcan/contracts/locale";

export interface NamedOption {
  id: number;
  name: string;
}

export function toOptions(
  rows: readonly { id: number; translations: Translations<{ name: string }> }[],
): NamedOption[] {
  return rows.map(({ id, translations }) => ({ id, name: primaryName(translations) }));
}
