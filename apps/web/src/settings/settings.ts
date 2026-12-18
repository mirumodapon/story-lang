export const THEME_PREFERENCES = ["system", "ayu-light", "ayu-mirage", "ayu-dark"] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export const READING_MODES = ["paged", "scroll"] as const;

export type ReadingMode = (typeof READING_MODES)[number];

export interface ReadingPosition {
  readonly blockIndex: number;
  readonly offsetPx: number;
}

export interface ReadingProgress {
  readonly chapterIndex: number;
  readonly chapterCount: number;
  /** Where the reader stopped inside `chapterIndex`. */
  readonly position?: ReadingPosition;
  /** How much of the story has been read, 0 to 100, as last worked out by the reader. */
  readonly percent?: number;
}

export interface Settings {
  readonly theme: ThemePreference;
  readonly colorByPartOfSpeech: boolean;
  readonly readingMode: ReadingMode;
  readonly progress: Readonly<Record<string, ReadingProgress>>;
  /** Ids of stories moved off the main shelf, most recently archived first. */
  readonly archived: readonly string[];
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  colorByPartOfSpeech: true,
  readingMode: "paged",
  progress: {},
  archived: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (THEME_PREFERENCES as readonly string[]).includes(value);
}

function isReadingMode(value: unknown): value is ReadingMode {
  return typeof value === "string" && (READING_MODES as readonly string[]).includes(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0;
}

function readPosition(value: unknown): ReadingPosition | undefined {
  if (!isRecord(value)) return undefined;
  const { blockIndex, offsetPx } = value;
  if (!isCount(blockIndex) || typeof offsetPx !== "number" || !Number.isFinite(offsetPx)) {
    return undefined;
  }
  return { blockIndex, offsetPx };
}

function readPercent(value: unknown): number | undefined {
  return isCount(value) && value <= 100 ? value : undefined;
}

function readArchived(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && id !== ""))];
}

function readProgress(value: unknown): Record<string, ReadingProgress> {
  if (!isRecord(value)) return {};
  const progress: Record<string, ReadingProgress> = {};
  for (const [storyId, entry] of Object.entries(value)) {
    if (!isRecord(entry)) continue;
    const { chapterIndex, chapterCount } = entry;
    if (isCount(chapterIndex) && isCount(chapterCount) && chapterIndex <= chapterCount) {
      const position = readPosition(entry["position"]);
      const percent = readPercent(entry["percent"]);
      progress[storyId] = {
        chapterIndex,
        chapterCount,
        ...(position === undefined ? {} : { position }),
        ...(percent === undefined ? {} : { percent }),
      };
    }
  }
  return progress;
}

export function readSettings(value: unknown): Settings {
  if (!isRecord(value)) return DEFAULT_SETTINGS;
  return {
    theme: isThemePreference(value["theme"]) ? value["theme"] : DEFAULT_SETTINGS.theme,
    colorByPartOfSpeech:
      typeof value["colorByPartOfSpeech"] === "boolean"
        ? value["colorByPartOfSpeech"]
        : DEFAULT_SETTINGS.colorByPartOfSpeech,
    readingMode: isReadingMode(value["readingMode"])
      ? value["readingMode"]
      : DEFAULT_SETTINGS.readingMode,
    progress: readProgress(value["progress"]),
    archived: readArchived(value["archived"]),
  };
}
