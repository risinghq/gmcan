import type { PublicMethod, PublicResearchLine } from "@gmcan/contracts/public";

export type PublicationRow = {
  id: number;
  title: string;
  meta: string;
};

export type ResearchLineView = Omit<PublicResearchLine, "publications"> & {
  publications: PublicationRow[];
};

export type ResearchViewModel = {
  lines: ResearchLineView[];
  methods: PublicMethod[];
};
