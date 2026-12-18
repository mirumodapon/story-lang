import { isSupportedSource } from "@ai-story/story-parser";
import {
  validateStoryConfig,
  type StoryConfig,
  type ValidationIssue,
} from "@ai-story/story-schema";

export interface PickedFile {
  readonly path: string;
  readonly bytes: Uint8Array;
}

export type StoryFolderProblem =
  | { readonly code: "missing-config" }
  | { readonly code: "invalid-json" }
  | { readonly code: "invalid-config"; readonly issues: readonly ValidationIssue[] }
  | { readonly code: "missing-source"; readonly source: string }
  | { readonly code: "unsupported-source"; readonly source: string };

export type StoryFolderResult =
  | {
      readonly ok: true;
      readonly folderName: string;
      readonly config: StoryConfig;
      readonly files: Readonly<Record<string, Uint8Array>>;
    }
  | { readonly ok: false; readonly problem: StoryFolderProblem };

const CONFIG_FILE = "story.json";
const decoder = new TextDecoder();

function depth(path: string): number {
  return path.split("/").length;
}

function folderOf(path: string): string {
  const index = path.lastIndexOf("/");
  return index === -1 ? "" : path.slice(0, index + 1);
}

function lastSegment(folder: string): string {
  return folder.split("/").filter(Boolean).at(-1) ?? "";
}

export function readStoryFolder(picked: readonly PickedFile[]): StoryFolderResult {
  const configFile = picked
    .filter((file) => file.path === CONFIG_FILE || file.path.endsWith(`/${CONFIG_FILE}`))
    .toSorted((a, b) => depth(a.path) - depth(b.path))[0];
  if (configFile === undefined) return { ok: false, problem: { code: "missing-config" } };

  let json: unknown;
  try {
    json = JSON.parse(decoder.decode(configFile.bytes));
  } catch {
    return { ok: false, problem: { code: "invalid-json" } };
  }
  const validation = validateStoryConfig(json);
  if (!validation.ok) {
    return { ok: false, problem: { code: "invalid-config", issues: validation.errors } };
  }

  const root = folderOf(configFile.path);
  const files: Record<string, Uint8Array> = {};
  for (const file of picked) {
    if (!file.path.startsWith(root)) continue;
    const relative = file.path.slice(root.length);
    if (relative.split("/").some((part) => part.startsWith("."))) continue;
    files[relative] = file.bytes;
  }

  const { source } = validation.config;
  if (files[source] === undefined) return { ok: false, problem: { code: "missing-source", source } };
  if (!isSupportedSource(source)) {
    return { ok: false, problem: { code: "unsupported-source", source } };
  }
  return { ok: true, folderName: lastSegment(root), config: validation.config, files };
}

export function chooseStoryId(name: string, takenIds: ReadonlySet<string>): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "story";
  if (!takenIds.has(slug)) return slug;
  let suffix = 2;
  while (takenIds.has(`${slug}-${suffix}`)) suffix += 1;
  return `${slug}-${suffix}`;
}
