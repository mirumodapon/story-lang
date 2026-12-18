import type { StoryDocument } from "@ai-story/story-schema";

import { parseEpub } from "./parse-epub";
import { parseMarkdown } from "./parse-markdown";
import { parsePlainText } from "./parse-text";

export interface ParsedStorySource {
  readonly document: StoryDocument;
  readonly embeddedAssets: ReadonlyMap<string, Uint8Array>;
}

export const SUPPORTED_SOURCE_EXTENSIONS = [".md", ".markdown", ".epub", ".txt"] as const;

export class UnsupportedSourceError extends Error {
  override readonly name = "UnsupportedSourceError";
}

const decoder = new TextDecoder();

function extensionOf(fileName: string): string {
  const index = fileName.lastIndexOf(".");
  return index === -1 ? "" : fileName.slice(index).toLowerCase();
}

export function isSupportedSource(fileName: string): boolean {
  return (SUPPORTED_SOURCE_EXTENSIONS as readonly string[]).includes(extensionOf(fileName));
}

export function parseStorySource(fileName: string, bytes: Uint8Array): ParsedStorySource {
  switch (extensionOf(fileName)) {
    case ".md":
    case ".markdown":
      return { document: parseMarkdown(decoder.decode(bytes)), embeddedAssets: new Map() };
    case ".txt":
      return { document: parsePlainText(decoder.decode(bytes)), embeddedAssets: new Map() };
    case ".epub": {
      const epub = parseEpub(bytes);
      return { document: epub.document, embeddedAssets: epub.assets };
    }
    default:
      throw new UnsupportedSourceError(fileName);
  }
}
