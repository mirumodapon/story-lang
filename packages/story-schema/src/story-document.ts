import type { PartOfSpeech } from "./part-of-speech";

export type Inline =
  | { readonly type: "text"; readonly value: string }
  | { readonly type: "emphasis"; readonly children: readonly Inline[] }
  | { readonly type: "strong"; readonly children: readonly Inline[] }
  | { readonly type: "link"; readonly href: string; readonly children: readonly Inline[] }
  | { readonly type: "code"; readonly value: string }
  | { readonly type: "break" }
  | VocabularyInline;

export interface VocabularyInline {
  readonly type: "vocabulary";
  readonly entryId: string;
  readonly original: string;
  readonly target: string;
  readonly partOfSpeech: PartOfSpeech;
}

export type Block =
  | {
      readonly type: "heading";
      readonly level: 1 | 2 | 3 | 4 | 5 | 6;
      readonly children: readonly Inline[];
    }
  | { readonly type: "paragraph"; readonly children: readonly Inline[] }
  | { readonly type: "blockquote"; readonly children: readonly Block[] }
  | {
      readonly type: "list";
      readonly ordered: boolean;
      readonly items: readonly (readonly Block[])[];
    }
  | { readonly type: "image"; readonly src: string; readonly alt: string }
  /** `language` comes from a `language-*` class, e.g. a Markdown fence info string. */
  | { readonly type: "code"; readonly value: string; readonly language?: string }
  | { readonly type: "rule" }
  /** Where the author wants a new page in page-turning mode; invisible when scrolling. */
  | { readonly type: "pageBreak" };

export interface Chapter {
  readonly title: string;
  readonly blocks: readonly Block[];
}

export interface StoryDocument {
  readonly chapters: readonly Chapter[];
}
