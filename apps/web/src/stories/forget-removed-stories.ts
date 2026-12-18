import type { StoryDownloads } from "../offline/story-downloads";
import { loadSession, saveSession } from "../session/session-state";
import { withOnlyStories } from "../settings/settings-actions";
import type { KeyValueStorage, SettingsStore } from "../settings/settings-store";

export interface StoredStoryData {
  readonly settings: SettingsStore;
  readonly sessionStorage: KeyValueStorage;
  readonly downloads?: StoryDownloads | undefined;
}

function storyOfPath(path: string): string | undefined {
  const match = /^\/read\/([^/?#]+)/.exec(path);
  return match?.[1] === undefined ? undefined : decodeURIComponent(match[1]);
}

/**
 * Forgets everything kept on this device about stories that are gone from the site: reading
 * progress, the archive list, the page to reopen on launch and offline copies.
 */
export async function forgetRemovedStories(
  storyIds: ReadonlySet<string>,
  data: StoredStoryData,
): Promise<void> {
  data.settings.update(withOnlyStories(storyIds));

  const session = loadSession(data.sessionStorage);
  const sessionStory = session === undefined ? undefined : storyOfPath(session.path);
  if (sessionStory !== undefined && !storyIds.has(sessionStory)) {
    saveSession(data.sessionStorage, { path: "/", scroll: { kind: "offset", y: 0 } });
  }

  await data.downloads?.removeAllExcept(storyIds).catch(() => []);
}
