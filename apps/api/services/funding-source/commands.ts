import type { FundingSourceWrite } from "@gmcan/contracts/admin";

import { db } from "../../db/client.js";

export async function createFundingSource(data: FundingSourceWrite) {
  const result = await db.insertInto("funding_source").values(data).executeTakeFirstOrThrow();
  return Number(result.insertId);
}

export async function updateFundingSource(id: number, data: FundingSourceWrite) {
  await db.updateTable("funding_source").set(data).where("id", "=", id).execute();
}

export async function deleteFundingSource(id: number) {
  await db.deleteFrom("funding_source").where("id", "=", id).execute();
}
