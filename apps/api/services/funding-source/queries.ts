import { db } from "../../db/client.js";

export async function listFundingSources() {
  return db
    .selectFrom("funding_source")
    .selectAll()
    .orderBy("name", (order) => order.collate("nocase"))
    .execute();
}

export async function getFundingSource(id: number) {
  const row = await db
    .selectFrom("funding_source")
    .selectAll()
    .select((eb) =>
      eb
        .exists(
          eb.selectFrom("project").select("project.id").whereRef("project.fundingSourceId", "=", "funding_source.id"),
        )
        .as("inUse"),
    )
    .where("id", "=", id)
    .executeTakeFirst();
  return row && { ...row, inUse: Boolean(row.inUse) };
}
