import { ContentVersionApi } from "@gmcan/contracts/api";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { getFrontendUrl, withRequestOrigin } from "./config.js";
import { mount } from "./http/bind.js";
import { loadActor } from "./middleware/authz.js";
import { bumpContentVersionOnWrite } from "./middleware/content-version.js";
import { onError, onNotFound } from "./middleware/error.js";
import { publicCache } from "./middleware/public-cache.js";
import { requireRequestLocale } from "./middleware/public-locale.js";
import { requireSession } from "./middleware/session.js";
import { serverTiming } from "./middleware/timing.js";
import AdminAccountRoutes from "./routes/admin/account.js";
import AdminAnalyticsRoutes from "./routes/admin/analytics.js";
import AdminAssetsRoutes from "./routes/admin/assets.js";
import AdminAuthRoutes from "./routes/admin/auth.js";
import AdminDashboardRoutes from "./routes/admin/dashboard.js";
import AdminEmailRoutes from "./routes/admin/email.js";
import AdminEventsRoutes from "./routes/admin/events.js";
import AdminFundingSourcesRoutes from "./routes/admin/funding-sources.js";
import { AdminEquipmentRoutes, AdminGroupRoutes, AdminSoftwareRoutes } from "./routes/admin/group.js";
import AdminJournalsRoutes from "./routes/admin/journals.js";
import AdminMembersRoutes from "./routes/admin/members.js";
import AdminMethodsRoutes from "./routes/admin/methods.js";
import AdminNewsKindsRoutes from "./routes/admin/news-kinds.js";
import AdminNewsRoutes from "./routes/admin/news.js";
import AdminOwnPublicationsRoutes from "./routes/admin/own-publications.js";
import AdminProjectsRoutes from "./routes/admin/projects.js";
import AdminPublicationsRoutes from "./routes/admin/publications.js";
import AdminResearchLinesRoutes from "./routes/admin/research-lines.js";
import AdminUniversitiesRoutes from "./routes/admin/universities.js";
import PublicAnalyticsRoutes from "./routes/public/content/analytics.js";
import PublicAssetsRoutes from "./routes/public/content/assets.js";
import PublicEquipmentRoutes from "./routes/public/content/equipment.js";
import PublicEventsRoutes from "./routes/public/content/events.js";
import PublicGroupRoutes from "./routes/public/content/group.js";
import PublicHomeRoutes from "./routes/public/content/home.js";
import PublicLookupRoutes from "./routes/public/content/lookup.js";
import PublicMembersRoutes from "./routes/public/content/members.js";
import PublicNewsRoutes from "./routes/public/content/news.js";
import PublicProjectsRoutes from "./routes/public/content/projects.js";
import PublicPublicationsRoutes from "./routes/public/content/publications.js";
import PublicResearchRoutes from "./routes/public/content/research.js";
import PublicSearchRoutes from "./routes/public/content/search.js";
import PublicSitemapRoutes from "./routes/public/content/sitemap.js";
import PublicSoftwareRoutes from "./routes/public/content/software.js";
import ContentVersionRoutes from "./routes/public/operational/content-version.js";
import { emailRoutes } from "./routes/public/operational/email.js";

export const app = new Hono({ strict: false });
const publicContentApi = new Hono({ strict: false });
const adminApi = new Hono({ strict: false });

app.onError(onError);
app.notFound(onNotFound);
app.use("*", (c, next) => withRequestOrigin(c.req.url, next));

app.use(
  "*",
  cors({
    origin: getFrontendUrl(),
    credentials: true,
    allowHeaders: ["Content-Type", "Accept"],
    allowMethods: ["GET", "POST", "OPTIONS", "PUT", "DELETE"],
  }),
);

app.use(ContentVersionApi.base, serverTiming);
publicContentApi.use("*", serverTiming);
publicContentApi.use("*", requireRequestLocale);
publicContentApi.use("*", publicCache);
mount(publicContentApi, "/api", [
  PublicHomeRoutes,
  PublicNewsRoutes,
  PublicPublicationsRoutes,
  PublicMembersRoutes,
  PublicProjectsRoutes,
  PublicEventsRoutes,
  PublicResearchRoutes,
  PublicSoftwareRoutes,
  PublicAnalyticsRoutes,
  PublicEquipmentRoutes,
  PublicGroupRoutes,
  PublicLookupRoutes,
  PublicSearchRoutes,
  PublicSitemapRoutes,
]);
publicContentApi.route("/assets", PublicAssetsRoutes);

// The session middleware exempts only sign-in and logout under /admin/*.
adminApi.use("*", requireRequestLocale);
adminApi.use("*", requireSession);
adminApi.use("*", loadActor);
adminApi.use("*", bumpContentVersionOnWrite);
mount(adminApi, "/admin", [
  AdminAuthRoutes,
  AdminAccountRoutes,
  AdminOwnPublicationsRoutes,
  AdminAssetsRoutes,
  AdminDashboardRoutes,
  AdminAnalyticsRoutes,
  AdminEmailRoutes,
  AdminMembersRoutes,
  AdminNewsRoutes,
  AdminPublicationsRoutes,
  AdminProjectsRoutes,
  AdminEventsRoutes,
  AdminJournalsRoutes,
  AdminFundingSourcesRoutes,
  AdminNewsKindsRoutes,
  AdminUniversitiesRoutes,
  AdminResearchLinesRoutes,
  AdminMethodsRoutes,
  AdminGroupRoutes,
  AdminSoftwareRoutes,
  AdminEquipmentRoutes,
]);

mount(app, "", [emailRoutes(), ContentVersionRoutes]);
app.route("/api", publicContentApi);
app.route("/admin", adminApi);
