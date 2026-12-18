import { describe, expect, it } from "vitest";

import { isValidStoryId } from "../src/story-id";

describe("isValidStoryId", () => {
  it.each(["little-fox", "story1", "a-b-c"])("accepts %s", (id) => {
    expect(isValidStoryId(id)).toBe(true);
  });

  it.each(["", "Little-Fox", "-fox", "fox-", "fox--den", "小狐狸", "fox den"])(
    "rejects %j",
    (id) => {
      expect(isValidStoryId(id)).toBe(false);
    },
  );
});
