import * as z from "zod";

import {
  AccountSchema,
  LoginRequestSchema,
  LoginResponseSchema,
  PasskeyAnswerSchema,
  PasskeyIdParamSchema,
  PasskeyOptionsSchema,
  PasskeySchema,
} from "../admin/account.js";
import type { Permission } from "../admin/account.js";
import { AssetTargetSchema } from "../admin/assets.js";
import {
  AdminEquipmentSchema,
  AdminMethodSchema,
  AdminResearchLineSchema,
  AdminSoftwareSchema,
  EquipmentFieldsSchema,
  inGroup,
  MethodWriteSchema,
  ResearchLineWriteSchema,
  SoftwareWriteSchema,
} from "../admin/content.js";
import { DashboardSummarySchema } from "../admin/dashboard.js";
import { EmailSettingsSchema, EmailSettingsWriteSchema } from "../admin/email.js";
import { AboutWriteSchema, AdminAboutSchema, AdminGroupSchema, GroupWriteSchema } from "../admin/group.js";
import {
  AdminMemberListItemSchema,
  AdminMemberListQuerySchema,
  AdminMemberSchema,
  AuthorSearchQuerySchema,
  EmailExistsSchema,
  EmailQuerySchema,
  MemberCreateSchema,
  MemberProfileWriteSchema,
  MemberPublishabilitySchema,
  MemberWriteSchema,
  PasswordChangeSchema,
  PasswordWriteSchema,
} from "../admin/member.js";
import {
  AdminNewsListQuerySchema,
  AdminNewsListResponseSchema,
  AdminNewsSchema,
  NewsWriteSchema,
} from "../admin/news.js";
import {
  AdminProjectListItemSchema,
  AdminProjectListQuerySchema,
  AdminProjectSchema,
  ProjectWriteSchema,
} from "../admin/project.js";
import {
  AdminPublicationListItemSchema,
  AdminPublicationListQuerySchema,
  AdminPublicationSchema,
  AuthorCandidateSchema,
  PublicationWriteSchema,
} from "../admin/publication.js";
import {
  AdminEventSchema,
  AdminUniversitySchema,
  EventWriteSchema,
  AdminFundingSourceSchema,
  AdminJournalSchema,
  AdminNewsKindSchema,
  NewsKindSchema,
  NewsKindWriteSchema,
  FundingSourceSchema,
  FundingSourceWriteSchema,
  JournalSchema,
  JournalWriteSchema,
  UniversitySchema,
  UniversityWriteSchema,
} from "../admin/ref.js";
import { type Endpoint, resource } from "../endpoint.js";
import { AnalyticsSettingsSchema } from "../public/analytics.js";
import { CreatedSchema, GroupIdParamSchema, IdParamSchema, NoContentSchema, OkStatusSchema } from "../public/common.js";
import { PublicEventSchema } from "../public/event.js";

const params = IdParamSchema;
const ok = OkStatusSchema;

/**
 * The five endpoints of a collection whose reads need `read` and whose writes need `write`. A
 * create body may carry fields an update never changes, such as the owning group. A collection whose
 * records own a file slot takes the file with the create and the update.
 */
function crud<
  const L extends z.ZodType,
  const G extends z.ZodType,
  const W extends z.ZodType,
  const C extends z.ZodType = W,
  const Q extends z.ZodType | undefined = undefined,
  const F extends "optional" | undefined = undefined,
>(read: Permission, write: Permission, schemas: { list: L; item: G; write: W; create?: C; query?: Q; file?: F }) {
  return {
    list: {
      method: "GET",
      path: "/",
      permission: read,
      query: schemas.query as Q,
      response: schemas.list,
    },
    get: { method: "GET", path: "/:id", permission: read, params, response: schemas.item },
    create: {
      method: "POST",
      path: "/",
      permission: write,
      body: (schemas.create ?? schemas.write) as C,
      file: schemas.file as F,
      response: CreatedSchema,
      status: 201,
    },
    update: {
      method: "PUT",
      path: "/:id",
      permission: write,
      params,
      body: schemas.write,
      file: schemas.file as F,
      response: ok,
    },
    remove: { method: "DELETE", path: "/:id", permission: write, params, response: ok },
  } as const satisfies Record<string, Endpoint>;
}

export const AdminAuthApi = resource("/admin/auth", {
  login: { method: "POST", path: "/login", limited: true, body: LoginRequestSchema, response: LoginResponseSchema },
  logout: { method: "POST", path: "/logout", response: NoContentSchema, status: 204 },
  passkeyOptions: { method: "POST", path: "/passkey/options", response: PasskeyOptionsSchema },
  passkeyLogin: { method: "POST", path: "/passkey", body: PasskeyAnswerSchema, response: LoginResponseSchema },
});

export const AdminAccountApi = resource("/admin/account", {
  me: { method: "GET", path: "/me", permission: "account.self.read", response: AccountSchema },
  profile: { method: "GET", path: "/profile", permission: "account.self.read", response: AdminMemberSchema },
  publishability: {
    method: "GET",
    path: "/profile/publishability",
    permission: "account.self.read",
    response: MemberPublishabilitySchema,
  },
  updateProfile: {
    method: "PUT",
    path: "/profile",
    permission: "account.self.write",
    body: MemberProfileWriteSchema,
    response: ok,
  },
  uploadPhoto: {
    method: "PUT",
    path: "/profile/photo",
    permission: "account.self.write",
    file: "required",
    response: ok,
  },
  changePassword: {
    method: "PUT",
    path: "/password",
    permission: "account.self.write",
    body: PasswordChangeSchema,
    response: ok,
  },
  passkeys: { method: "GET", path: "/passkeys", permission: "account.self.read", response: z.array(PasskeySchema) },
  passkeyOptions: {
    method: "POST",
    path: "/passkeys/options",
    permission: "account.self.write",
    response: PasskeyOptionsSchema,
  },
  addPasskey: {
    method: "POST",
    path: "/passkeys",
    permission: "account.self.write",
    body: PasskeyAnswerSchema,
    response: ok,
  },
  removePasskey: {
    method: "DELETE",
    path: "/passkeys/:id",
    permission: "account.self.write",
    params: PasskeyIdParamSchema,
    response: ok,
  },
});

export const AdminAssetsApi = resource("/admin/assets", {
  upload: {
    method: "PUT",
    path: "/",
    permission: "content.write",
    file: "required",
    body: AssetTargetSchema,
    response: ok,
  },
  remove: { method: "DELETE", path: "/", permission: "content.write", body: AssetTargetSchema, response: ok },
});

export const AdminDashboardApi = resource("/admin/dashboard", {
  summary: { method: "GET", path: "/summary", permission: "analytics.read", response: DashboardSummarySchema },
});

export const AdminAnalyticsApi = resource("/admin/analytics", {
  get: { method: "GET", path: "/", permission: "analytics.read", response: AnalyticsSettingsSchema },
  update: {
    method: "PUT",
    path: "/",
    permission: "analytics.write",
    body: AnalyticsSettingsSchema,
    response: ok,
  },
});

export const AdminEmailApi = resource("/admin/email", {
  get: { method: "GET", path: "/", permission: "email.read", response: EmailSettingsSchema },
  update: { method: "PUT", path: "/", permission: "email.write", body: EmailSettingsWriteSchema, response: ok },
});

export const AdminNewsApi = resource(
  "/admin/news",
  crud("news.read", "news.write", {
    query: AdminNewsListQuerySchema,
    list: AdminNewsListResponseSchema,
    item: AdminNewsSchema,
    write: NewsWriteSchema,
    file: "optional",
  }),
);

export const AdminMembersApi = resource("/admin/members", {
  ...crud("members.read", "members.write", {
    query: AdminMemberListQuerySchema,
    list: z.array(AdminMemberListItemSchema),
    item: AdminMemberSchema,
    write: MemberWriteSchema,
    create: MemberCreateSchema,
    file: "optional",
  }),
  emailExists: {
    method: "GET",
    path: "/exists/email",
    permission: "members.read",
    query: EmailQuerySchema,
    response: EmailExistsSchema,
  },
  searchAuthors: {
    method: "GET",
    path: "/authors/search",
    permission: "refs.read",
    query: AuthorSearchQuerySchema,
    response: z.array(AuthorCandidateSchema),
  },
  publishability: {
    method: "GET",
    path: "/:id/publishability",
    permission: "members.read",
    params,
    response: MemberPublishabilitySchema,
  },
  setPassword: {
    method: "PUT",
    path: "/:id/password",
    permission: "members.write",
    params,
    body: PasswordWriteSchema,
    response: ok,
  },
});

export const AdminPublicationsApi = resource(
  "/admin/publications",
  crud("publications.read", "publications.write", {
    query: AdminPublicationListQuerySchema,
    list: z.array(AdminPublicationListItemSchema),
    item: AdminPublicationSchema,
    write: PublicationWriteSchema,
    file: "optional",
  }),
);

/** The caller's own publications, for a member without `publications.write`. */
export const AdminOwnPublicationsApi = resource("/admin/account/publications", {
  get: {
    method: "GET",
    path: "/:id",
    permission: "account.self.read",
    params,
    response: AdminPublicationSchema,
  },
  create: {
    method: "POST",
    path: "/",
    permission: "account.self.write",
    body: PublicationWriteSchema,
    file: "optional",
    response: CreatedSchema,
    status: 201,
  },
  update: {
    method: "PUT",
    path: "/:id",
    permission: "account.self.write",
    params,
    body: PublicationWriteSchema,
    file: "optional",
    response: ok,
  },
});

export const AdminProjectsApi = resource(
  "/admin/projects",
  crud("projects.read", "projects.write", {
    query: AdminProjectListQuerySchema,
    list: z.array(AdminProjectListItemSchema),
    item: AdminProjectSchema,
    write: ProjectWriteSchema,
  }),
);

export const AdminEventsApi = resource(
  "/admin/events",
  crud("refs.read", "refs.write", {
    list: z.array(PublicEventSchema),
    item: AdminEventSchema,
    write: EventWriteSchema,
  }),
);

export const AdminJournalsApi = resource(
  "/admin/ref/journal",
  crud("refs.read", "refs.write", {
    list: z.array(JournalSchema),
    item: AdminJournalSchema,
    write: JournalWriteSchema,
  }),
);

export const AdminFundingSourcesApi = resource(
  "/admin/ref/funding-source",
  crud("refs.read", "refs.write", {
    list: z.array(FundingSourceSchema),
    item: AdminFundingSourceSchema,
    write: FundingSourceWriteSchema,
  }),
);

export const AdminNewsKindsApi = resource(
  "/admin/ref/news-kind",
  crud("refs.read", "refs.write", {
    list: z.array(NewsKindSchema),
    item: AdminNewsKindSchema,
    write: NewsKindWriteSchema,
  }),
);

export const AdminUniversitiesApi = resource(
  "/admin/ref/university",
  crud("refs.read", "refs.write", {
    list: z.array(UniversitySchema),
    item: AdminUniversitySchema,
    write: UniversityWriteSchema,
  }),
);

export const AdminResearchLinesApi = resource(
  "/admin/research-lines",
  crud("content.read", "content.write", {
    list: z.array(AdminResearchLineSchema),
    item: AdminResearchLineSchema,
    write: ResearchLineWriteSchema,
    create: inGroup(ResearchLineWriteSchema),
    file: "optional",
  }),
);

export const AdminMethodsApi = resource(
  "/admin/methods",
  crud("content.read", "content.write", {
    list: z.array(AdminMethodSchema),
    item: AdminMethodSchema,
    write: MethodWriteSchema,
    create: inGroup(MethodWriteSchema),
    file: "optional",
  }),
);

export const AdminGroupApi = resource("/admin/group", {
  list: { method: "GET", path: "/", permission: "content.read", response: z.array(AdminGroupSchema) },
  update: { method: "PUT", path: "/:id", permission: "content.write", params, body: GroupWriteSchema, response: ok },
  about: { method: "GET", path: "/:id/about", permission: "content.read", params, response: z.array(AdminAboutSchema) },
  updateAbout: {
    method: "PUT",
    path: "/about/:id",
    permission: "content.write",
    params,
    body: AboutWriteSchema,
    file: "optional",
    response: ok,
  },
  software: {
    method: "GET",
    path: "/:groupId/software",
    permission: "content.read",
    params: GroupIdParamSchema,
    response: z.array(AdminSoftwareSchema),
  },
  equipment: {
    method: "GET",
    path: "/:groupId/equipment",
    permission: "content.read",
    params: GroupIdParamSchema,
    response: z.array(AdminEquipmentSchema),
  },
});

const { list: _softwareList, ...softwareEndpoints } = crud("content.read", "content.write", {
  list: z.array(AdminSoftwareSchema),
  item: AdminSoftwareSchema,
  write: SoftwareWriteSchema,
  create: inGroup(SoftwareWriteSchema),
});
export const AdminSoftwareApi = resource("/admin/group/software", softwareEndpoints);

const { list: _equipmentList, ...equipmentEndpoints } = crud("content.read", "content.write", {
  list: z.array(AdminEquipmentSchema),
  item: AdminEquipmentSchema,
  write: EquipmentFieldsSchema,
  create: inGroup(EquipmentFieldsSchema),
});
export const AdminEquipmentApi = resource("/admin/group/equipment", equipmentEndpoints);
