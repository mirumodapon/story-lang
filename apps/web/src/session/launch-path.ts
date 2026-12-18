export interface LaunchContext {
  readonly basename: string;
  readonly currentPath: string;
  readonly isStandalone: boolean;
}

function trimTrailingSlashes(path: string): string {
  return path.replace(/\/+$/, "");
}

export function restoredLaunchPath(
  context: LaunchContext,
  savedPath: string | undefined,
): string | undefined {
  if (!context.isStandalone || savedPath === undefined || savedPath === "/") return undefined;
  const base = trimTrailingSlashes(context.basename);
  if (trimTrailingSlashes(context.currentPath) !== base) return undefined;
  return base + savedPath;
}

export function isStandaloneDisplay(): boolean {
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    navigatorWithStandalone.standalone === true
  );
}
