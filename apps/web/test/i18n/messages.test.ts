import { describe, expect, it } from "vitest";

import { languageName } from "../../src/i18n/language-name";
import { t } from "../../src/i18n/messages";

describe("t", () => {
  it("fills placeholders and leaves unknown ones visible", () => {
    expect(t("library.wordCount", { count: 12 })).toBe("12 個單字");
    expect(t("library.wordCount")).toBe("{count} 個單字");
  });
});

describe("languageName", () => {
  it("names the language without its region", () => {
    expect(languageName("en")).toBe("英文");
    expect(languageName("ja")).toBe("日文");
    expect(languageName("zh-TW")).toBe("中文");
  });
});
