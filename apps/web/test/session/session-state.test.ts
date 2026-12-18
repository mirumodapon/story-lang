import { describe, expect, it } from "vitest";

import { SESSION_STORAGE_KEY, loadSession, saveSession } from "../../src/session/session-state";
import { MemoryStorage } from "../support/memory-storage";

describe("session state", () => {
  it("round-trips the path and reading position", () => {
    const storage = new MemoryStorage();
    const state = {
      path: "/read/little-fox/2",
      scroll: { kind: "block", index: 4, offsetPx: -12.5 },
    } as const;

    saveSession(storage, state);

    expect(loadSession(storage)).toEqual(state);
  });

  it("returns nothing when there is no usable saved path", () => {
    const empty = new MemoryStorage();
    const corrupted = new MemoryStorage();
    corrupted.setItem(SESSION_STORAGE_KEY, "{");
    const external = new MemoryStorage();
    external.setItem(SESSION_STORAGE_KEY, JSON.stringify({ path: "https://evil.example" }));

    expect(loadSession(empty)).toBeUndefined();
    expect(loadSession(corrupted)).toBeUndefined();
    expect(loadSession(external)).toBeUndefined();
  });

  it("keeps the path but starts at the top when the scroll position is malformed", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SESSION_STORAGE_KEY,
      JSON.stringify({ path: "/settings", scroll: { kind: "block", index: -1, offsetPx: 0 } }),
    );

    expect(loadSession(storage)).toEqual({ path: "/settings", scroll: { kind: "offset", y: 0 } });
  });
});
