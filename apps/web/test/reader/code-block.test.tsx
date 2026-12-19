import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { CodeBlock } from "../../src/reader/code-block";

afterEach(cleanup);

describe("CodeBlock", () => {
  it("highlights code in a known language without changing its text", async () => {
    const { container, findByText } = render(
      <CodeBlock value={'const a = "<b>";'} language="js" />,
    );

    const keyword = await findByText("const");
    expect(keyword.className).toBe("hljs-keyword");
    expect(container.querySelector(".hljs-string")?.textContent).toBe('"<b>"');
    expect(container.querySelector("b")).toBeNull();
    expect(container.textContent).toBe('const a = "<b>";');
  });

  it("shows plain text when the language is missing or unknown", async () => {
    const { container } = render(
      <>
        <CodeBlock value="let a" language={undefined} />
        <CodeBlock value="let b" language="no-such-language" />
      </>,
    );

    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(container.querySelector(".hljs")).toBeNull();
    expect(container.textContent).toBe("let alet b");
  });
});
