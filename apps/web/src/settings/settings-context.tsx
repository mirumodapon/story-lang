import { createContext, use, useSyncExternalStore, type ReactNode } from "react";

import type { Settings } from "./settings";
import type { SettingsStore } from "./settings-store";

const SettingsStoreContext = createContext<SettingsStore | null>(null);

export function SettingsProvider({
  store,
  children,
}: {
  readonly store: SettingsStore;
  readonly children: ReactNode;
}) {
  return <SettingsStoreContext value={store}>{children}</SettingsStoreContext>;
}

export function useSettingsStore(): SettingsStore {
  const store = use(SettingsStoreContext);
  if (store === null) throw new Error("useSettingsStore must be used inside SettingsProvider");
  return store;
}

export function useSettings(): Settings {
  const store = useSettingsStore();
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
