import type { Chapter, StoryDocument } from "@ai-story/story-schema";
import { unzipSync } from "fflate";

import { directoryOf, resolveArchivePath } from "./archive-path";
import { elementsByLocalName } from "./elements-by-local-name";
import { htmlToBlocks } from "./html-to-blocks";
import { inlinesToText } from "./inline-text";

export interface ParsedEpub {
  readonly document: StoryDocument;
  readonly title?: string;
  readonly language?: string;
  readonly assets: ReadonlyMap<string, Uint8Array>;
}

export class EpubFormatError extends Error {
  override readonly name = "EpubFormatError";
}

interface ManifestItem {
  readonly path: string;
  readonly mediaType: string;
  readonly properties: readonly string[];
}

const XHTML_MEDIA_TYPES = new Set(["application/xhtml+xml", "text/html"]);
const decoder = new TextDecoder();

function readText(files: Record<string, Uint8Array>, path: string): string {
  const bytes = files[path];
  if (bytes === undefined) throw new EpubFormatError(`missing file: ${path}`);
  return decoder.decode(bytes);
}

function parseXml(text: string): Document {
  const document = new DOMParser().parseFromString(text, "application/xml");
  if (elementsByLocalName(document, "parsererror").length > 0) {
    throw new EpubFormatError("malformed xml");
  }
  return document;
}

function parseMarkup(text: string): Document {
  const strict = new DOMParser().parseFromString(text, "application/xhtml+xml");
  if (elementsByLocalName(strict, "parsererror").length === 0) return strict;
  return new DOMParser().parseFromString(text, "text/html");
}

function firstText(root: Document, localName: string): string | undefined {
  const text = elementsByLocalName(root, localName)[0]?.textContent?.trim();
  return text === undefined || text === "" ? undefined : text;
}

function findPackagePath(files: Record<string, Uint8Array>): string {
  const container = parseXml(readText(files, "META-INF/container.xml"));
  const path = elementsByLocalName(container, "rootfile")[0]?.getAttribute("full-path");
  if (path === null || path === undefined) throw new EpubFormatError("missing rootfile");
  return path;
}

function readManifest(opf: Document, packageDirectory: string): Map<string, ManifestItem> {
  const manifest = new Map<string, ManifestItem>();
  for (const item of elementsByLocalName(opf, "item")) {
    const id = item.getAttribute("id");
    const href = item.getAttribute("href");
    const path = href === null ? undefined : resolveArchivePath(packageDirectory, href);
    if (id === null || path === undefined) continue;
    manifest.set(id, {
      path,
      mediaType: item.getAttribute("media-type") ?? "",
      properties: (item.getAttribute("properties") ?? "").split(/\s+/).filter(Boolean),
    });
  }
  return manifest;
}

function readNavTitles(files: Record<string, Uint8Array>, navPath: string): Map<string, string> {
  const titles = new Map<string, string>();
  const nav = parseMarkup(readText(files, navPath));
  const navElements = elementsByLocalName(nav, "nav");
  const tocNav =
    navElements.find((element) =>
      (element.getAttribute("epub:type") ?? element.getAttribute("type") ?? "").includes("toc"),
    ) ?? navElements[0];
  if (tocNav === undefined) return titles;
  for (const anchor of elementsByLocalName(tocNav, "a")) {
    const href = anchor.getAttribute("href");
    const path = href === null ? undefined : resolveArchivePath(directoryOf(navPath), href);
    const title = anchor.textContent?.replace(/[ \t\n\r\f]+/g, " ").trim();
    if (path !== undefined && title && !titles.has(path)) titles.set(path, title);
  }
  return titles;
}

function readNcxTitles(files: Record<string, Uint8Array>, ncxPath: string): Map<string, string> {
  const titles = new Map<string, string>();
  const ncx = parseXml(readText(files, ncxPath));
  for (const point of elementsByLocalName(ncx, "navPoint")) {
    const src = elementsByLocalName(point, "content")[0]?.getAttribute("src");
    const label = elementsByLocalName(point, "text")[0]
      ?.textContent?.replace(/[ \t\n\r\f]+/g, " ")
      .trim();
    const path = src == null ? undefined : resolveArchivePath(directoryOf(ncxPath), src);
    if (path !== undefined && label && !titles.has(path)) titles.set(path, label);
  }
  return titles;
}

function readTocTitles(
  files: Record<string, Uint8Array>,
  opf: Document,
  manifest: Map<string, ManifestItem>,
): Map<string, string> {
  const nav = [...manifest.values()].find((item) => item.properties.includes("nav"));
  if (nav !== undefined && files[nav.path] !== undefined) return readNavTitles(files, nav.path);
  const ncxId = elementsByLocalName(opf, "spine")[0]?.getAttribute("toc");
  const ncx =
    (ncxId == null ? undefined : manifest.get(ncxId)) ??
    [...manifest.values()].find((item) => item.mediaType === "application/x-dtbncx+xml");
  if (ncx !== undefined && files[ncx.path] !== undefined) return readNcxTitles(files, ncx.path);
  return new Map();
}

function readChapter(
  files: Record<string, Uint8Array>,
  path: string,
  tocTitle: string | undefined,
): Chapter | undefined {
  const page = parseMarkup(readText(files, path));
  const body = elementsByLocalName(page, "body")[0];
  if (body === undefined) return undefined;
  const blocks = htmlToBlocks(body, {
    resolveImage: (src) => resolveArchivePath(directoryOf(path), src),
  });
  const first = blocks[0];
  const firstHeading = first?.type === "heading" ? inlinesToText(first.children) : undefined;
  const title = tocTitle ?? firstHeading ?? "";
  const isHeadingRepeated = firstHeading !== undefined && firstHeading === title;
  const content = isHeadingRepeated ? blocks.slice(1) : blocks;
  return content.length === 0 ? undefined : { title, blocks: content };
}

export function parseEpub(bytes: Uint8Array): ParsedEpub {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    throw new EpubFormatError("not a zip archive");
  }
  const packagePath = findPackagePath(files);
  const opf = parseXml(readText(files, packagePath));
  const manifest = readManifest(opf, directoryOf(packagePath));
  const tocTitles = readTocTitles(files, opf, manifest);

  const chapters: Chapter[] = [];
  for (const itemRef of elementsByLocalName(opf, "itemref")) {
    if (itemRef.getAttribute("linear") === "no") continue;
    const item = manifest.get(itemRef.getAttribute("idref") ?? "");
    if (item === undefined || !XHTML_MEDIA_TYPES.has(item.mediaType)) continue;
    if (item.properties.includes("nav") || files[item.path] === undefined) continue;
    const chapter = readChapter(files, item.path, tocTitles.get(item.path));
    if (chapter !== undefined) chapters.push(chapter);
  }

  const assets = new Map<string, Uint8Array>();
  for (const item of manifest.values()) {
    const file = files[item.path];
    if (item.mediaType.startsWith("image/") && file !== undefined) assets.set(item.path, file);
  }

  const title = firstText(opf, "title");
  const language = firstText(opf, "language");
  return {
    document: { chapters },
    assets,
    ...(title === undefined ? {} : { title }),
    ...(language === undefined ? {} : { language }),
  };
}
