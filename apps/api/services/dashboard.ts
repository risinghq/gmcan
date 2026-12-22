import { DEFAULT_LOCALE, type Locale } from "@gmcan/contracts/locale";

import { db } from "../db/client.js";
import { MEMBER_TYPE_LABELS, PUBLICATION_KIND_LABELS } from "../lib/labels.js";

export interface DashboardCountItem<TCode extends string = string> {
  code: TCode;
  label: string;
  count: number;
}

function labelled<TCode extends string>(
  rows: { code: TCode; count: string | number | bigint }[],
  label: (code: TCode) => string,
): DashboardCountItem<TCode>[] {
  return rows
    .map(({ code, count }) => ({ code, label: label(code), count: Number(count) }))
    .toSorted((a, b) => a.label.localeCompare(b.label));
}

export async function getDashboardSummary(locale: Locale = DEFAULT_LOCALE) {
  const [members, publications] = await Promise.all([
    db
      .selectFrom("member")
      .where("isActive", "=", 1)
      .select((eb) => ["memberTypeCode as code", eb.fn.count<number>("id").as("count")])
      .groupBy("memberTypeCode")
      .execute(),
    db
      .selectFrom("publication")
      .select((eb) => ["kindCode as code", eb.fn.count<number>("id").as("count")])
      .groupBy("kindCode")
      .execute(),
  ]);

  return {
    membersByType: labelled(members, (code) => MEMBER_TYPE_LABELS[code][locale].name),
    publicationsByKind: labelled(publications, (code) => PUBLICATION_KIND_LABELS[code][locale]),
  };
}
