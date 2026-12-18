import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";

import {
  StorySourceMissingError,
  loadStoryDocument,
  type ObjectUrls,
} from "../../src/stories/load-story-document";
import { memoryFiles, storyConfig } from "../support/story-fixtures";

class FakeObjectUrls implements ObjectUrls {
  readonly created: string[] = [];
  readonly revoked: string[] = [];

  create(_bytes: Uint8Array, type: string): string {
    const url = `blob:${this.created.length}:${type}`;
    this.created.push(url);
    return url;
  }

  revoke(url: string): void {
    this.revoked.push(url);
  }
}

function page(body: string): string {
  return `<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><body>${body}</body></html>`;
}

function epubWithImage(): Uint8Array {
  return zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8(
      '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="content.opf"/></rootfiles></container>',
    ),
    "content.opf": strToU8(
      '<package xmlns="http://www.idpf.org/2007/opf"><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/><item id="i" href="img/a.png" media-type="image/png"/></manifest><spine><itemref idref="c"/></spine></package>',
    ),
    "c.xhtml": strToU8(page('<h1>一</h1><p>月亮</p><img src="img/a.png" alt=""/><img src="img/a.png" alt=""/>')),
    "img/a.png": new Uint8Array([1, 2, 3]),
  });
}

describe("loadStoryDocument", () => {
  it("resolves markdown images against the story folder and keeps external ones", async () => {
    const config = storyConfig({ source: "text/story.md" });
    const files = memoryFiles({
      "text/story.md": "![a](../images/a.svg)\n\n![b](https://example.com/b.png)\n\n![c](/etc/passwd)",
      "images/a.svg": "<svg/>",
    });

    const loaded = await loadStoryDocument(config, files, new FakeObjectUrls());

    expect(loaded.document.chapters[0]?.blocks).toEqual([
      { type: "image", src: "memory://images/a.svg", alt: "a" },
      { type: "image", src: "https://example.com/b.png", alt: "b" },
    ]);
  });

  it("serves epub images through object urls that are released together", async () => {
    const config = storyConfig({ source: "book.epub" });
    const objectUrls = new FakeObjectUrls();

    const loaded = await loadStoryDocument(config, memoryFiles({ "book.epub": epubWithImage() }), objectUrls);
    loaded.release();

    expect(loaded.document.chapters[0]?.blocks.filter((block) => block.type === "image")).toEqual([
      { type: "image", src: "blob:0:image/png", alt: "" },
      { type: "image", src: "blob:0:image/png", alt: "" },
    ]);
    expect(objectUrls.revoked).toEqual(["blob:0:image/png"]);
  });

  it("rejects with a clear error when the source file is missing", async () => {
    const loading = loadStoryDocument(storyConfig(), memoryFiles({}), new FakeObjectUrls());

    await expect(loading).rejects.toBeInstanceOf(StorySourceMissingError);
  });
});
