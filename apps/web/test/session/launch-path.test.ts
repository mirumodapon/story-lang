import { describe, expect, it } from "vitest";

import { restoredLaunchPath } from "../../src/session/launch-path";

describe("restoredLaunchPath", () => {
  it("reopens the saved page when the installed app starts at its start url", () => {
    const context = { basename: "/", currentPath: "/", isStandalone: true };

    expect(restoredLaunchPath(context, "/read/little-fox/2")).toBe("/read/little-fox/2");
  });

  it("keeps the base path of a site served from a subfolder", () => {
    const context = { basename: "/ai-story/", currentPath: "/ai-story", isStandalone: true };

    expect(restoredLaunchPath(context, "/settings")).toBe("/ai-story/settings");
  });

  it("leaves browser tabs alone", () => {
    const context = { basename: "/", currentPath: "/", isStandalone: false };

    expect(restoredLaunchPath(context, "/read/little-fox/2")).toBeUndefined();
  });

  it("respects a deep link the app was opened with", () => {
    const context = { basename: "/", currentPath: "/read/other/1", isStandalone: true };

    expect(restoredLaunchPath(context, "/read/little-fox/2")).toBeUndefined();
  });

  it("does nothing without a saved page or when the saved page is the start page", () => {
    const context = { basename: "/", currentPath: "/", isStandalone: true };

    expect(restoredLaunchPath(context, undefined)).toBeUndefined();
    expect(restoredLaunchPath(context, "/")).toBeUndefined();
  });
});
