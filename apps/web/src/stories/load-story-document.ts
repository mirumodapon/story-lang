import type { StoryConfig, StoryDocument } from "@ai-story/story-schema";
import { parseStorySource } from "@ai-story/story-parser";

import { resolveImages } from "./resolve-images";
import type { StoryFiles } from "./story-entry";

export interface LoadedStoryDocument {
  readonly document: StoryDocument;
  release(): void;
}

export class StorySourceMissingError extends Error {
  override readonly name = "StorySourceMissingError";
}

export interface ObjectUrls {
  create(bytes: Uint8Array, type: string): string;
  revoke(url: string): void;
}

const IMAGE_TYPES: Readonly<Record<string, string>> = {
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  png: "image/png",
  svg: "image/svg+xml",
  webp: "image/webp",
};

const EXTERNAL_IMAGE = /^https?:\/\//i;

function imageType(path: string): string {
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return IMAGE_TYPES[extension] ?? "application/octet-stream";
}

function joinRelative(sourcePath: string, reference: string): string | undefined {
  if (reference.startsWith("/") || /^[a-z][a-z0-9+.-]*:/i.test(reference)) return undefined;
  const parts = sourcePath.split("/").slice(0, -1);
  for (const part of reference.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      if (parts.length === 0) return undefined;
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return parts.join("/");
}

export async function loadStoryDocument(
  config: StoryConfig,
  files: StoryFiles,
  objectUrls: ObjectUrls,
): Promise<LoadedStoryDocument> {
  const bytes = await files.readFile(config.source);
  if (bytes === undefined) throw new StorySourceMissingError(config.source);
  const parsed = parseStorySource(config.source, bytes);

  const createdUrls: string[] = [];
  const embeddedUrls = new Map<string, string>();
  const embeddedUrl = (path: string): string | undefined => {
    const cached = embeddedUrls.get(path);
    if (cached !== undefined) return cached;
    const asset = parsed.embeddedAssets.get(path);
    if (asset === undefined) return undefined;
    const url = objectUrls.create(asset, imageType(path));
    createdUrls.push(url);
    embeddedUrls.set(path, url);
    return url;
  };

  const document = resolveImages(parsed.document, (src) => {
    if (EXTERNAL_IMAGE.test(src)) return src;
    if (parsed.embeddedAssets.size > 0) return embeddedUrl(src);
    const path = joinRelative(config.source, src);
    return path === undefined ? undefined : files.fileUrl(path);
  });

  return {
    document,
    release: () => {
      for (const url of createdUrls) objectUrls.revoke(url);
    },
  };
}

export const browserObjectUrls: ObjectUrls = {
  create: (bytes, type) => URL.createObjectURL(new Blob([bytes as BlobPart], { type })),
  revoke: (url) => URL.revokeObjectURL(url),
};
