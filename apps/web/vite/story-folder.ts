import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { isValidStoryId, validateStoryConfig, type StoryConfig } from "@ai-story/story-schema";

export interface StoryFolder {
  readonly id: string;
  readonly config: StoryConfig;
  readonly files: readonly string[];
}

export interface StoryFolderScan {
  readonly stories: readonly StoryFolder[];
  readonly problems: readonly string[];
}

const SUPPORTED_SOURCE = /\.(?:md|markdown|epub|txt)$/i;

async function listFiles(directory: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const relative = prefix + entry.name;
    if (entry.isDirectory()) {
      files.push(...(await listFiles(path.join(directory, entry.name), `${relative}/`)));
    } else if (entry.isFile()) {
      files.push(relative);
    }
  }
  return files;
}

async function readStoryFolder(
  root: string,
  id: string,
): Promise<{ story?: StoryFolder; problem?: string }> {
  if (!isValidStoryId(id)) return { problem: `${id}: folder name must be kebab-case` };
  const directory = path.join(root, id);
  let raw: string;
  try {
    raw = await readFile(path.join(directory, "story.json"), "utf8");
  } catch {
    return { problem: `${id}: missing story.json` };
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { problem: `${id}: story.json is not valid JSON` };
  }
  const validation = validateStoryConfig(json);
  if (!validation.ok) {
    const details = validation.errors.map((issue) => `${issue.path || "(root)"} ${issue.code}`);
    return { problem: `${id}: ${details.join(", ")}` };
  }
  const files = await listFiles(directory);
  const { source } = validation.config;
  if (!files.includes(source)) return { problem: `${id}: source file ${source} not found` };
  if (!SUPPORTED_SOURCE.test(source)) return { problem: `${id}: unsupported source ${source}` };
  return { story: { id, config: validation.config, files } };
}

export async function scanStoryFolders(root: string): Promise<StoryFolderScan> {
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch {
    return { stories: [], problems: [] };
  }
  const stories: StoryFolder[] = [];
  const problems: string[] = [];
  const ids = entries
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .toSorted();
  for (const id of ids) {
    const result = await readStoryFolder(root, id);
    if (result.story !== undefined) stories.push(result.story);
    if (result.problem !== undefined) problems.push(result.problem);
  }
  return { stories, problems };
}

export async function isFile(filePath: string): Promise<boolean> {
  try {
    return (await stat(filePath)).isFile();
  } catch {
    return false;
  }
}
