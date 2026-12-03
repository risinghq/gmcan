/** The API's public routes sit under /api/ and the dashboard's under /admin/, on whatever origin serves it. */
export function apiArea(url: string | URL): "public" | "admin" | undefined {
  const { pathname } = new URL(url);
  if (pathname.startsWith("/api/")) return "public";
  if (pathname.startsWith("/admin/")) return "admin";
  return undefined;
}
