import { readSettings, type Settings } from "./settings";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface SettingsStore {
  getSnapshot(): Settings;
  subscribe(listener: () => void): () => void;
  update(change: (settings: Settings) => Settings): void;
}

export const SETTINGS_STORAGE_KEY = "ai-story:settings";

function load(storage: KeyValueStorage): Settings {
  const raw = storage.getItem(SETTINGS_STORAGE_KEY);
  if (raw === null) return readSettings(undefined);
  try {
    return readSettings(JSON.parse(raw));
  } catch {
    return readSettings(undefined);
  }
}

export function createSettingsStore(storage: KeyValueStorage): SettingsStore {
  let settings = load(storage);
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => settings,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update(change) {
      const next = change(settings);
      if (next === settings) return;
      settings = next;
      storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      for (const listener of listeners) listener();
    },
  };
}
