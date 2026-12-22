// Written by `bun run routes` from the endpoint tables in ./api.
import type * as Tables from "./api/index.js";
import type { Routes } from "./endpoint.js";

export const AdminAccountApi: Routes<typeof Tables.AdminAccountApi> = {
  base: "/admin/account",
  endpoints: {
    me: { method: "GET", path: "/me", base: "/admin/account" },
    profile: { method: "GET", path: "/profile", base: "/admin/account" },
    publishability: { method: "GET", path: "/profile/publishability", base: "/admin/account" },
    updateProfile: { method: "PUT", path: "/profile", base: "/admin/account" },
    uploadPhoto: { method: "PUT", path: "/profile/photo", base: "/admin/account", file: "required" },
    changePassword: { method: "PUT", path: "/password", base: "/admin/account" },
    passkeys: { method: "GET", path: "/passkeys", base: "/admin/account" },
    passkeyOptions: { method: "POST", path: "/passkeys/options", base: "/admin/account" },
    addPasskey: { method: "POST", path: "/passkeys", base: "/admin/account" },
    removePasskey: { method: "DELETE", path: "/passkeys/:id", base: "/admin/account" },
  },
};

export const AdminAnalyticsApi: Routes<typeof Tables.AdminAnalyticsApi> = {
  base: "/admin/analytics",
  endpoints: {
    get: { method: "GET", path: "/", base: "/admin/analytics" },
    update: { method: "PUT", path: "/", base: "/admin/analytics" },
  },
};

export const AdminAssetsApi: Routes<typeof Tables.AdminAssetsApi> = {
  base: "/admin/assets",
  endpoints: {
    upload: { method: "PUT", path: "/", base: "/admin/assets", file: "required" },
    remove: { method: "DELETE", path: "/", base: "/admin/assets" },
  },
};

export const AdminAuthApi: Routes<typeof Tables.AdminAuthApi> = {
  base: "/admin/auth",
  endpoints: {
    login: { method: "POST", path: "/login", base: "/admin/auth" },
    logout: { method: "POST", path: "/logout", base: "/admin/auth", status: 204 },
    passkeyOptions: { method: "POST", path: "/passkey/options", base: "/admin/auth" },
    passkeyLogin: { method: "POST", path: "/passkey", base: "/admin/auth" },
  },
};

export const AdminDashboardApi: Routes<typeof Tables.AdminDashboardApi> = {
  base: "/admin/dashboard",
  endpoints: { summary: { method: "GET", path: "/summary", base: "/admin/dashboard" } },
};

export const AdminEmailApi: Routes<typeof Tables.AdminEmailApi> = {
  base: "/admin/email",
  endpoints: {
    get: { method: "GET", path: "/", base: "/admin/email" },
    update: { method: "PUT", path: "/", base: "/admin/email" },
  },
};

export const AdminEquipmentApi: Routes<typeof Tables.AdminEquipmentApi> = {
  base: "/admin/group/equipment",
  endpoints: {
    get: { method: "GET", path: "/:id", base: "/admin/group/equipment" },
    create: { method: "POST", path: "/", base: "/admin/group/equipment", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/group/equipment" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/group/equipment" },
  },
};

export const AdminEventsApi: Routes<typeof Tables.AdminEventsApi> = {
  base: "/admin/events",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/events" },
    get: { method: "GET", path: "/:id", base: "/admin/events" },
    create: { method: "POST", path: "/", base: "/admin/events", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/events" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/events" },
  },
};

export const AdminFundingSourcesApi: Routes<typeof Tables.AdminFundingSourcesApi> = {
  base: "/admin/ref/funding-source",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/ref/funding-source" },
    get: { method: "GET", path: "/:id", base: "/admin/ref/funding-source" },
    create: { method: "POST", path: "/", base: "/admin/ref/funding-source", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/ref/funding-source" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/ref/funding-source" },
  },
};

export const AdminGroupApi: Routes<typeof Tables.AdminGroupApi> = {
  base: "/admin/group",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/group" },
    update: { method: "PUT", path: "/:id", base: "/admin/group" },
    about: { method: "GET", path: "/:id/about", base: "/admin/group" },
    updateAbout: { method: "PUT", path: "/about/:id", base: "/admin/group", file: "optional" },
    software: { method: "GET", path: "/:groupId/software", base: "/admin/group" },
    equipment: { method: "GET", path: "/:groupId/equipment", base: "/admin/group" },
  },
};

export const AdminJournalsApi: Routes<typeof Tables.AdminJournalsApi> = {
  base: "/admin/ref/journal",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/ref/journal" },
    get: { method: "GET", path: "/:id", base: "/admin/ref/journal" },
    create: { method: "POST", path: "/", base: "/admin/ref/journal", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/ref/journal" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/ref/journal" },
  },
};

export const AdminMembersApi: Routes<typeof Tables.AdminMembersApi> = {
  base: "/admin/members",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/members" },
    get: { method: "GET", path: "/:id", base: "/admin/members" },
    create: { method: "POST", path: "/", base: "/admin/members", file: "optional", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/members", file: "optional" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/members" },
    emailExists: { method: "GET", path: "/exists/email", base: "/admin/members" },
    searchAuthors: { method: "GET", path: "/authors/search", base: "/admin/members" },
    publishability: { method: "GET", path: "/:id/publishability", base: "/admin/members" },
    setPassword: { method: "PUT", path: "/:id/password", base: "/admin/members" },
  },
};

export const AdminMethodsApi: Routes<typeof Tables.AdminMethodsApi> = {
  base: "/admin/methods",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/methods" },
    get: { method: "GET", path: "/:id", base: "/admin/methods" },
    create: { method: "POST", path: "/", base: "/admin/methods", file: "optional", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/methods", file: "optional" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/methods" },
  },
};

export const AdminNewsApi: Routes<typeof Tables.AdminNewsApi> = {
  base: "/admin/news",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/news" },
    get: { method: "GET", path: "/:id", base: "/admin/news" },
    create: { method: "POST", path: "/", base: "/admin/news", file: "optional", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/news", file: "optional" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/news" },
  },
};

export const AdminNewsKindsApi: Routes<typeof Tables.AdminNewsKindsApi> = {
  base: "/admin/ref/news-kind",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/ref/news-kind" },
    get: { method: "GET", path: "/:id", base: "/admin/ref/news-kind" },
    create: { method: "POST", path: "/", base: "/admin/ref/news-kind", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/ref/news-kind" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/ref/news-kind" },
  },
};

export const AdminOwnPublicationsApi: Routes<typeof Tables.AdminOwnPublicationsApi> = {
  base: "/admin/account/publications",
  endpoints: {
    get: { method: "GET", path: "/:id", base: "/admin/account/publications" },
    create: { method: "POST", path: "/", base: "/admin/account/publications", file: "optional", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/account/publications", file: "optional" },
  },
};

export const AdminProjectsApi: Routes<typeof Tables.AdminProjectsApi> = {
  base: "/admin/projects",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/projects" },
    get: { method: "GET", path: "/:id", base: "/admin/projects" },
    create: { method: "POST", path: "/", base: "/admin/projects", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/projects" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/projects" },
  },
};

export const AdminPublicationsApi: Routes<typeof Tables.AdminPublicationsApi> = {
  base: "/admin/publications",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/publications" },
    get: { method: "GET", path: "/:id", base: "/admin/publications" },
    create: { method: "POST", path: "/", base: "/admin/publications", file: "optional", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/publications", file: "optional" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/publications" },
  },
};

export const AdminResearchLinesApi: Routes<typeof Tables.AdminResearchLinesApi> = {
  base: "/admin/research-lines",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/research-lines" },
    get: { method: "GET", path: "/:id", base: "/admin/research-lines" },
    create: { method: "POST", path: "/", base: "/admin/research-lines", file: "optional", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/research-lines", file: "optional" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/research-lines" },
  },
};

export const AdminSoftwareApi: Routes<typeof Tables.AdminSoftwareApi> = {
  base: "/admin/group/software",
  endpoints: {
    get: { method: "GET", path: "/:id", base: "/admin/group/software" },
    create: { method: "POST", path: "/", base: "/admin/group/software", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/group/software" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/group/software" },
  },
};

export const AdminUniversitiesApi: Routes<typeof Tables.AdminUniversitiesApi> = {
  base: "/admin/ref/university",
  endpoints: {
    list: { method: "GET", path: "/", base: "/admin/ref/university" },
    get: { method: "GET", path: "/:id", base: "/admin/ref/university" },
    create: { method: "POST", path: "/", base: "/admin/ref/university", status: 201 },
    update: { method: "PUT", path: "/:id", base: "/admin/ref/university" },
    remove: { method: "DELETE", path: "/:id", base: "/admin/ref/university" },
  },
};

export const ContentVersionApi: Routes<typeof Tables.ContentVersionApi> = {
  base: "/api/content-version",
  endpoints: { get: { method: "GET", path: "/", base: "/api/content-version" } },
};

export const EmailApi: Routes<typeof Tables.EmailApi> = {
  base: "/api/email",
  endpoints: {
    contact: { method: "POST", path: "/contact", base: "/api/email" },
    requestReset: { method: "POST", path: "/password-reset/request", base: "/api/email" },
    verifyReset: { method: "POST", path: "/password-reset/verify", base: "/api/email" },
    confirmReset: { method: "POST", path: "/password-reset/confirm", base: "/api/email" },
  },
};

export const PublicAnalyticsApi: Routes<typeof Tables.PublicAnalyticsApi> = {
  base: "/api/analytics",
  endpoints: { get: { method: "GET", path: "/", base: "/api/analytics" } },
};

export const PublicEquipmentApi: Routes<typeof Tables.PublicEquipmentApi> = {
  base: "/api/equipment",
  endpoints: { list: { method: "GET", path: "/", base: "/api/equipment" } },
};

export const PublicEventsApi: Routes<typeof Tables.PublicEventsApi> = {
  base: "/api/events",
  endpoints: {
    list: { method: "GET", path: "/", base: "/api/events" },
    get: { method: "GET", path: "/:id", base: "/api/events" },
  },
};

export const PublicGroupApi: Routes<typeof Tables.PublicGroupApi> = {
  base: "/api/group",
  endpoints: {
    get: { method: "GET", path: "/", base: "/api/group" },
    about: { method: "GET", path: "/:id/about", base: "/api/group" },
    software: { method: "GET", path: "/:groupId/software", base: "/api/group" },
    equipment: { method: "GET", path: "/:groupId/equipment", base: "/api/group" },
  },
};

export const PublicHomeApi: Routes<typeof Tables.PublicHomeApi> = {
  base: "/api/home",
  endpoints: { get: { method: "GET", path: "/", base: "/api/home" } },
};

export const PublicLookupApi: Routes<typeof Tables.PublicLookupApi> = {
  base: "/api/lookup",
  endpoints: { get: { method: "GET", path: "/", base: "/api/lookup" } },
};

export const PublicMembersApi: Routes<typeof Tables.PublicMembersApi> = {
  base: "/api/members",
  endpoints: {
    list: { method: "GET", path: "/", base: "/api/members" },
    get: { method: "GET", path: "/:slug", base: "/api/members" },
  },
};

export const PublicNewsApi: Routes<typeof Tables.PublicNewsApi> = {
  base: "/api/news",
  endpoints: {
    list: { method: "GET", path: "/", base: "/api/news" },
    get: { method: "GET", path: "/:slug", base: "/api/news" },
  },
};

export const PublicProjectsApi: Routes<typeof Tables.PublicProjectsApi> = {
  base: "/api/projects",
  endpoints: { list: { method: "GET", path: "/", base: "/api/projects" } },
};

export const PublicPublicationsApi: Routes<typeof Tables.PublicPublicationsApi> = {
  base: "/api/publications",
  endpoints: {
    list: { method: "GET", path: "/", base: "/api/publications" },
    get: { method: "GET", path: "/:id", base: "/api/publications" },
  },
};

export const PublicResearchApi: Routes<typeof Tables.PublicResearchApi> = {
  base: "/api/research",
  endpoints: { get: { method: "GET", path: "/", base: "/api/research" } },
};

export const PublicSearchApi: Routes<typeof Tables.PublicSearchApi> = {
  base: "/api/search",
  endpoints: { get: { method: "GET", path: "/", base: "/api/search" } },
};

export const PublicSitemapApi: Routes<typeof Tables.PublicSitemapApi> = {
  base: "/api/sitemap",
  endpoints: { get: { method: "GET", path: "/", base: "/api/sitemap" } },
};

export const PublicSoftwareApi: Routes<typeof Tables.PublicSoftwareApi> = {
  base: "/api/software",
  endpoints: { list: { method: "GET", path: "/", base: "/api/software" } },
};
