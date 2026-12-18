import { describe, expect, it } from "vitest";

import { launchUrl } from "../../src/session/launch-path";

const AT_START = { basename: "/", pathname: "/", hash: "", isStandalone: true };

describe("launchUrl", () => {
  it("reopens the saved page when the installed app starts at its start url", () => {
    expect(launchUrl(AT_START, "/read/little-fox/2")).toBe("/#/read/little-fox/2");
    expect(launchUrl({ ...AT_START, hash: "#/" }, "/settings")).toBe("/#/settings");
  });

  it("keeps the base path of a site served from a subfolder", () => {
    const context = { ...AT_START, basename: "/ai-story/", pathname: "/ai-story" };

    expect(launchUrl(context, "/settings")).toBe("/ai-story/#/settings");
  });

  it("leaves browser tabs alone", () => {
    expect(launchUrl({ ...AT_START, isStandalone: false }, "/read/little-fox/2")).toBeUndefined();
  });

  it("respects a page the app was opened at", () => {
    expect(launchUrl({ ...AT_START, hash: "#/read/other/1" }, "/read/fox/2")).toBeUndefined();
  });

  it("does nothing without a saved page or when the saved page is the start page", () => {
    expect(launchUrl(AT_START, undefined)).toBeUndefined();
    expect(launchUrl(AT_START, "/")).toBeUndefined();
  });

  it("moves old path-style links into the hash, in browser tabs too", () => {
    const tab = { ...AT_START, isStandalone: false };

    expect(launchUrl({ ...tab, pathname: "/read/fox/2" }, undefined)).toBe("/#/read/fox/2");
    expect(
      launchUrl({ ...tab, basename: "/ai-story/", pathname: "/ai-story/settings" }, undefined),
    ).toBe("/ai-story/#/settings");
    expect(launchUrl({ ...tab, basename: "/ai-story/", pathname: "/other/x" }, undefined)).toBe(
      undefined,
    );
  });
});
