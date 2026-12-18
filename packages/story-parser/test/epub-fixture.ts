import { strToU8, zipSync } from "fflate";

export interface EpubFixtureOptions {
  readonly toc: "nav" | "ncx" | "none";
}

const CONTAINER = `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>
</container>`;

function opf(toc: EpubFixtureOptions["toc"]): string {
  const navItem =
    toc === "nav"
      ? '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>'
      : "";
  const ncxItem =
    toc === "ncx" ? '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>' : "";
  return `<?xml version="1.0"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>雨傘店的貓</dc:title>
    <dc:language>zh-TW</dc:language>
  </metadata>
  <manifest>
    ${navItem}${ncxItem}
    <item id="cover" href="text/cover.xhtml" media-type="application/xhtml+xml"/>
    <item id="c1" href="text/ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="c2" href="text/ch2.xhtml" media-type="application/xhtml+xml"/>
    <item id="notes" href="text/notes.xhtml" media-type="application/xhtml+xml"/>
    <item id="img" href="images/cat.png" media-type="image/png"/>
  </manifest>
  <spine${toc === "ncx" ? ' toc="ncx"' : ""}>
    <itemref idref="cover"/>
    <itemref idref="c2"/>
    <itemref idref="c1"/>
    <itemref idref="notes" linear="no"/>
  </spine>
</package>`;
}

function page(body: string): string {
  return `<?xml version="1.0" encoding="utf-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops">
<head><title>x</title></head><body>${body}</body></html>`;
}

const NAV = page(`<nav epub:type="toc"><ol>
  <li><a href="text/ch1.xhtml">第一章　雨</a></li>
  <li><a href="text/ch2.xhtml#start">第二章　貓</a></li>
</ol></nav>`);

const NCX = `<?xml version="1.0"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/"><navMap>
  <navPoint id="p1"><navLabel><text>一、雨</text></navLabel><content src="text/ch1.xhtml"/></navPoint>
</navMap></ncx>`;

export function buildEpub({ toc }: EpubFixtureOptions): Uint8Array {
  return zipSync({
    mimetype: strToU8("application/epub+zip"),
    "META-INF/container.xml": strToU8(CONTAINER),
    "OEBPS/content.opf": strToU8(opf(toc)),
    ...(toc === "nav" ? { "OEBPS/nav.xhtml": strToU8(NAV) } : {}),
    ...(toc === "ncx" ? { "OEBPS/toc.ncx": strToU8(NCX) } : {}),
    "OEBPS/text/cover.xhtml": strToU8(
      page(
        '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"><image xlink:href="../images/cat.png"/></svg>',
      ),
    ),
    "OEBPS/text/ch1.xhtml": strToU8(page("<h1>第一章　雨</h1><p>下雨了。</p>")),
    "OEBPS/text/ch2.xhtml": strToU8(
      page('<h2>貓來了</h2><p>貓<img src="../images/cat.png" alt="貓"/>坐著。</p>'),
    ),
    "OEBPS/text/notes.xhtml": strToU8(page("<p>附註</p>")),
    "OEBPS/images/cat.png": new Uint8Array([137, 80, 78, 71]),
  });
}
