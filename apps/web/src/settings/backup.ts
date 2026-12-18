import { isValidStoryId, validateStoryConfig } from "@ai-story/story-schema";

import type { ImportedStory } from "../stories/imported-story";
import { base64ToBytes, bytesToBase64 } from "./base64";
import { readSettings, type Settings } from "./settings";

export const BACKUP_FORMAT = "ai-story-backup";
export const BACKUP_VERSION = 1;

export interface Backup {
  readonly settings: Settings;
  readonly stories: readonly ImportedStory[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createBackup(backup: Backup, exportedAt: Date): string {
  return JSON.stringify({
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    settings: backup.settings,
    stories: backup.stories.map((story) => ({
      id: story.id,
      importedAt: story.importedAt,
      config: story.config,
      files: Object.fromEntries(
        Object.entries(story.files).map(([path, bytes]) => [path, bytesToBase64(bytes)]),
      ),
    })),
  });
}

function readStory(value: unknown): ImportedStory | undefined {
  if (!isRecord(value)) return undefined;
  const { id, importedAt, config, files } = value;
  if (typeof id !== "string" || !isValidStoryId(id)) return undefined;
  if (typeof importedAt !== "string" || !isRecord(files)) return undefined;
  const validation = validateStoryConfig(config);
  if (!validation.ok) return undefined;
  const decoded: Record<string, Uint8Array> = {};
  for (const [path, content] of Object.entries(files)) {
    if (typeof content !== "string") return undefined;
    try {
      decoded[path] = base64ToBytes(content);
    } catch {
      return undefined;
    }
  }
  if (decoded[validation.config.source] === undefined) return undefined;
  return { id, importedAt, config: validation.config, files: decoded };
}

export function readBackup(text: string): Backup | undefined {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!isRecord(json) || json["format"] !== BACKUP_FORMAT) return undefined;
  if (json["version"] !== BACKUP_VERSION || !Array.isArray(json["stories"])) return undefined;
  const stories: ImportedStory[] = [];
  for (const value of json["stories"]) {
    const story = readStory(value);
    if (story === undefined) return undefined;
    stories.push(story);
  }
  return { settings: readSettings(json["settings"]), stories };
}
