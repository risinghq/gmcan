import { seedAssets } from "./seed/assets.js";
import {
  seedNews,
  seedNewsKinds,
  seedFundingSources,
  seedJournals,
  seedUniversities,
  seedEvents,
  seedProjects,
  seedPublications,
} from "./seed/content.js";
import { seedEquipment, seedSoftware, seedAbout } from "./seed/infrastructure.js";
import { seedMembers } from "./seed/members.js";
import { seedResearchGroup, seedResearchLines, seedMethods, seedResearchLinks } from "./seed/research.js";

export async function seed(password: string) {
  await seedResearchGroup();
  await seedResearchLines();
  await seedMethods();
  await seedEquipment();
  await seedSoftware();
  await seedAbout();
  await seedMembers(password);
  await seedNewsKinds();
  await seedNews();
  await seedJournals();
  await seedUniversities();
  await seedEvents();
  await seedFundingSources();
  await seedProjects();
  await seedPublications();
  await seedResearchLinks();
  await seedAssets();
}
