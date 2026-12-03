import { beforeAll, expect, test } from "bun:test";

import { db } from "../db/client.js";
import { getDashboardSummary } from "../services/dashboard.js";
import { seedMember } from "./factories.js";

const EMAILS = ["dashboard.active@example.test", "dashboard.inactive@example.test"];

async function researcherCount() {
  const { membersByType } = await getDashboardSummary();
  return membersByType.find((item) => item.code === "researcher")?.count ?? 0;
}

beforeAll(() => db.deleteFrom("member").where("email", "in", EMAILS).execute());

test("the dashboard counts active members only", async () => {
  const before = await researcherCount();

  await seedMember({ email: EMAILS[0], isActive: 1 });
  await seedMember({ email: EMAILS[1], isActive: 0 });

  expect(await researcherCount()).toBe(before + 1);
});
