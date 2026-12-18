export interface LaunchContext {
  readonly basename: string;
  readonly pathname: string;
  readonly hash: string;
  readonly isStandalone: boolean;
}

function trimTrailingSlashes(path: string): string {
  return path.replace(/\/+$/, "");
}

function routeOf(hash: string): string {
  const route = hash.replace(/^#/, "");
  return route === "" ? "/" : route;
}

/**
 * The URL the app should start at, or undefined to keep the current one. Old path-style links
 * such as /read/fox/2 move into the hash; an installed app opened at its start URL reopens the
 * page saved when it was last closed.
 */
export function launchUrl(
  context: LaunchContext,
  savedPath: string | undefined,
): string | undefined {
  const base = trimTrailingSlashes(context.basename);
  const page = trimTrailingSlashes(context.pathname);
  if (routeOf(context.hash) === "/" && page.startsWith(`${base}/`) && page !== base) {
    return `${base}/#${page.slice(base.length)}`;
  }
  if (!context.isStandalone || savedPath === undefined || savedPath === "/") return undefined;
  if (page !== base || routeOf(context.hash) !== "/") return undefined;
  return `${base}/#${savedPath}`;
}

export function isStandaloneDisplay(): boolean {
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  );
}
