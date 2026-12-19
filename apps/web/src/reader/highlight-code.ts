import hljs from "highlight.js/lib/common";

/** Returns escaped, highlighted HTML, or undefined when the language is unknown. */
export function highlightCode(value: string, language: string): string | undefined {
  if (hljs.getLanguage(language) === undefined) return undefined;
  return hljs.highlight(value, { language, ignoreIllegals: true }).value;
}
