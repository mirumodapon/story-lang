import { createContext, use, useSyncExternalStore, type ReactNode } from "react";

import type { DownloadManager, DownloadSnapshot } from "./download-manager";

const DownloadContext = createContext<DownloadManager | null>(null);

export function DownloadProvider({
  manager,
  children,
}: {
  readonly manager: DownloadManager;
  readonly children: ReactNode;
}) {
  return <DownloadContext value={manager}>{children}</DownloadContext>;
}

const EMPTY: DownloadSnapshot = {};
const noSubscription = () => () => undefined;

/** Null when downloads are unavailable, such as in browsers without the Cache API. */
export function useDownloads(): { manager: DownloadManager; snapshot: DownloadSnapshot } | null {
  const manager = use(DownloadContext);
  const snapshot = useSyncExternalStore(
    manager?.subscribe ?? noSubscription,
    manager?.getSnapshot ?? (() => EMPTY),
  );
  return manager === null ? null : { manager, snapshot };
}
