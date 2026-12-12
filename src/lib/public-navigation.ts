// Preserve bookmarks from the former editions, including explicit /en links.
export function canonicalPath(path: string) {
  return path.replace(/^\/(?:en|es|pt|nl|fr|de|ar|hi|th)(?:\/+|$)/, "/");
}

function isPublicPath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !/^\/(api|admin|_next)(\/|$)/.test(path) && !/\.[a-z0-9]+$/i.test(path) && !/^\/opengraph-image(?:\/|$)/.test(path);
}

export function needsDocumentNavigation(href: string, currentHref: string, adsEnabled: boolean): boolean {
  if (!adsEnabled) return false;
  const current = new URL(currentHref);
  const next = new URL(href, current);
  return next.origin === current.origin && next.pathname !== current.pathname
    && isPublicPath(canonicalPath(next.pathname));
}
