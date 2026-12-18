import { describe, expect, it } from "vitest";

import { resolveTheme } from "../../src/settings/theme";

describe("resolveTheme", () => {
  it("follows the system with light and mirage", () => {
    expect(resolveTheme("system", false)).toBe("ayu-light");
    expect(resolveTheme("system", true)).toBe("ayu-mirage");
  });

  it("keeps an explicit choice regardless of the system", () => {
    expect(resolveTheme("ayu-dark", false)).toBe("ayu-dark");
    expect(resolveTheme("ayu-light", true)).toBe("ayu-light");
  });
});
