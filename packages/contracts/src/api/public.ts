import { z } from "zod";

import { resource } from "../endpoint.js";
import {
  ContentVersionSchema,
  GroupIdParamSchema,
  IdParamSchema,
  OkStatusSchema,
  SlugParamSchema,
} from "../public/common.js";
import {
  ContactRequestSchema,
  PasswordResetConfirmSchema,
  PasswordResetRequestSchema,
  PasswordResetTokenSchema,
} from "../public/email.js";
import { PublicEventSchema } from "../public/event.js";
import { PublicAboutSchema, PublicEquipmentSchema, PublicGroupSchema, PublicSoftwareSchema } from "../public/group.js";
import { PublicGroupTopicSchema, PublicHomeSchema } from "../public/home.js";
import { LookupDataSchema } from "../public/lookup.js";
import { PublicMemberProfileSchema, PublicMemberSchema } from "../public/member.js";
import { PublicNewsDetailSchema, PublicNewsListQuerySchema, PublicNewsListResponseSchema } from "../public/news.js";
import { PublicProjectSchema, PublicProjectsQuerySchema } from "../public/project.js";
import { PublicPublicationsQuerySchema, PublicPublicationWithAuthorsSchema } from "../public/publication.js";
import { GlobalSearchQuerySchema, GlobalSearchResultsSchema } from "../public/search.js";
import { SitemapSchema } from "../public/sitemap.js";

const params = IdParamSchema;
const ok = OkStatusSchema;

export const PublicHomeApi = resource("/api/home", {
  get: { method: "GET", path: "/", response: PublicHomeSchema },
});

export const PublicNewsApi = resource("/api/news", {
  list: { method: "GET", path: "/", query: PublicNewsListQuerySchema, response: PublicNewsListResponseSchema },
  get: { method: "GET", path: "/:slug", params: SlugParamSchema, response: PublicNewsDetailSchema },
});

export const PublicPublicationsApi = resource("/api/publications", {
  list: {
    method: "GET",
    path: "/",
    query: PublicPublicationsQuerySchema,
    response: z.array(PublicPublicationWithAuthorsSchema),
  },
  get: { method: "GET", path: "/:id", params, response: PublicPublicationWithAuthorsSchema },
});

export const PublicMembersApi = resource("/api/members", {
  list: { method: "GET", path: "/", response: z.array(PublicMemberSchema) },
  get: { method: "GET", path: "/:slug", params: SlugParamSchema, response: PublicMemberProfileSchema },
});

export const PublicProjectsApi = resource("/api/projects", {
  list: { method: "GET", path: "/", query: PublicProjectsQuerySchema, response: z.array(PublicProjectSchema) },
});

export const PublicEventsApi = resource("/api/events", {
  list: { method: "GET", path: "/", response: z.array(PublicEventSchema) },
  get: { method: "GET", path: "/:id", params, response: PublicEventSchema },
});

export const PublicResearchLinesApi = resource("/api/research-lines", {
  list: { method: "GET", path: "/", response: z.array(PublicGroupTopicSchema) },
  get: { method: "GET", path: "/:id", params, response: PublicGroupTopicSchema },
});

export const PublicMethodsApi = resource("/api/methods", {
  list: { method: "GET", path: "/", response: z.array(PublicGroupTopicSchema) },
  get: { method: "GET", path: "/:id", params, response: PublicGroupTopicSchema },
});

export const PublicSoftwareApi = resource("/api/software", {
  list: { method: "GET", path: "/", response: z.array(PublicSoftwareSchema) },
});

export const PublicEquipmentApi = resource("/api/equipment", {
  list: { method: "GET", path: "/", response: z.array(PublicEquipmentSchema) },
});

export const PublicGroupApi = resource("/api/group", {
  get: { method: "GET", path: "/", response: PublicGroupSchema },
  about: { method: "GET", path: "/:id/about", params, response: z.array(PublicAboutSchema) },
  software: {
    method: "GET",
    path: "/:groupId/software",
    params: GroupIdParamSchema,
    response: z.array(PublicSoftwareSchema),
  },
  equipment: {
    method: "GET",
    path: "/:groupId/equipment",
    params: GroupIdParamSchema,
    response: z.array(PublicEquipmentSchema),
  },
});

export const PublicLookupApi = resource("/api/lookup", {
  get: { method: "GET", path: "/", response: LookupDataSchema },
});

export const PublicSearchApi = resource("/api/search", {
  get: { method: "GET", path: "/", query: GlobalSearchQuerySchema, response: GlobalSearchResultsSchema },
});

export const PublicSitemapApi = resource("/api/sitemap", {
  get: { method: "GET", path: "/", response: SitemapSchema },
});

export const ContentVersionApi = resource("/api/content-version", {
  get: { method: "GET", path: "/", response: ContentVersionSchema },
});

export const EmailApi = resource("/api/email", {
  contact: { method: "POST", path: "/contact", body: ContactRequestSchema, response: ok },
  requestReset: { method: "POST", path: "/password-reset/request", body: PasswordResetRequestSchema, response: ok },
  verifyReset: { method: "POST", path: "/password-reset/verify", body: PasswordResetTokenSchema, response: ok },
  confirmReset: { method: "POST", path: "/password-reset/confirm", body: PasswordResetConfirmSchema, response: ok },
});
