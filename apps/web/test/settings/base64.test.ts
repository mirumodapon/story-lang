import { describe, expect, it } from "vitest";

import { base64ToBytes, bytesToBase64 } from "../../src/settings/base64";

describe("base64", () => {
  it("round-trips bytes larger than one encoding chunk", () => {
    const bytes = Uint8Array.from({ length: 70_000 }, (_, index) => index % 256);

    const decoded = base64ToBytes(bytesToBase64(bytes));

    expect(decoded).toEqual(bytes);
  });

  it("encodes like the standard alphabet", () => {
    expect(bytesToBase64(new TextEncoder().encode("hi?"))).toBe("aGk/");
  });
});
