import { useEffect, useState } from "react";

export function CodeBlock({
  value,
  language,
}: {
  readonly value: string;
  readonly language: string | undefined;
}) {
  const [highlighted, setHighlighted] = useState<{ source: string; html: string | undefined }>();
  const source = `${language ?? ""}\n${value}`;
  const html = highlighted?.source === source ? highlighted.html : undefined;

  useEffect(() => {
    if (language === undefined) return;
    let isCurrent = true;
    void import("./highlight-code").then(({ highlightCode }) => {
      if (isCurrent) setHighlighted({ source, html: highlightCode(value, language) });
    });
    return () => {
      isCurrent = false;
    };
  }, [source, value, language]);

  return (
    <pre className="overflow-x-auto rounded-box bg-base-200 p-4 font-mono text-sm">
      {html === undefined ? (
        <code>{value}</code>
      ) : (
        // highlight.js escapes the source text, so this markup holds only its own spans.
        // oxlint-disable-next-line react/no-danger
        <code
          className="hljs"
          data-language={language}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </pre>
  );
}
