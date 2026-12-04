/** Public marketing belongs on the main site. Assessment/API routes stay here. */
export const MAIN_SITE_ORIGIN = "https://simplesequence.ai";

const destinations: Record<string, string> = {
  "/": "/",
  "/solutions": "/solutions",
  "/industries": "/industries",
  "/process": "/process",
  "/offers": "/deployment",
  "/pricing": "/deployment",
  "/deployment": "/deployment",
  "/book": "/book",
  "/contact": "/book",
  "/privacy": "/privacy",
  "/privacy-policy": "/privacy",
  "/terms": "/terms",
};

export function publicPageDestination(pathname: string, search = ""): string | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  const target = path === "/blog" || path.startsWith("/blog/")
    ? "/"
    : destinations[path];
  if (target === undefined) return null;
  return `${MAIN_SITE_ORIGIN}${target}${search}`;
}
