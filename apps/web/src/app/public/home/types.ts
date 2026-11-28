import type { WorkCard } from "@app/shared/components/work-card.component";
import type { PublicGroupTopic, PublicationKindCode } from "@gmcan/contracts/public";

export type HomeCounter = {
  value: number;
  label: string;
  link: string;
  queryParams?: { type: PublicationKindCode };
};

export type HomeNewsItem = {
  slug: string;
  title: string;
  kind: string;
  publishedAt: string;
  dateLabel: string;
  author: string;
};

export type HomeViewModel = {
  summary: string;
  counters: HomeCounter[];
  researchLines: PublicGroupTopic[];
  methods: PublicGroupTopic[];
  recentWork: WorkCard[];
  publicationTotal: number;
  groupPhoto: string | null;
  groupEmail: string;
  news: HomeNewsItem[];
  newsTotal: number;
};
