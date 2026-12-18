import type { VocabularyEntry } from "@ai-story/story-schema";

import { codePointAt, hasWordBoundaries } from "./word-boundary";

export type TextSegment =
  | { readonly type: "text"; readonly value: string }
  | { readonly type: "match"; readonly entry: VocabularyEntry; readonly original: string };

export interface VocabularyMatcher {
  splitText(text: string): TextSegment[];
}

interface MatchForm {
  readonly entry: VocabularyEntry;
  readonly form: string;
  readonly foldedForm: string;
}

function fold(text: string): string {
  return text.toLowerCase();
}

function indexForms(entries: readonly VocabularyEntry[]): Map<string, MatchForm[]> {
  const formsByFirstCharacter = new Map<string, MatchForm[]>();
  for (const entry of entries) {
    if (!entry.enabled) continue;
    for (const form of entry.match) {
      const foldedForm = fold(form);
      const key = codePointAt(foldedForm, 0);
      const forms = formsByFirstCharacter.get(key) ?? [];
      forms.push({ entry, form, foldedForm });
      formsByFirstCharacter.set(key, forms);
    }
  }
  for (const forms of formsByFirstCharacter.values()) {
    forms.sort((a, b) => b.form.length - a.form.length);
  }
  return formsByFirstCharacter;
}

function matchesAt(text: string, index: number, candidate: MatchForm): boolean {
  const slice = text.slice(index, index + candidate.form.length);
  return candidate.entry.caseSensitive
    ? slice === candidate.form
    : fold(slice) === candidate.foldedForm;
}

export function createVocabularyMatcher(entries: readonly VocabularyEntry[]): VocabularyMatcher {
  const formsByFirstCharacter = indexForms(entries);

  function findAt(text: string, index: number): MatchForm | undefined {
    const candidates = formsByFirstCharacter.get(fold(codePointAt(text, index)));
    return candidates?.find(
      (candidate) =>
        matchesAt(text, index, candidate) &&
        hasWordBoundaries(text, index, index + candidate.form.length),
    );
  }

  return {
    splitText(text) {
      const segments: TextSegment[] = [];
      let plainStart = 0;
      let index = 0;
      while (index < text.length) {
        const found = findAt(text, index);
        if (found === undefined) {
          index += codePointAt(text, index).length;
          continue;
        }
        if (index > plainStart) {
          segments.push({ type: "text", value: text.slice(plainStart, index) });
        }
        const end = index + found.form.length;
        segments.push({ type: "match", entry: found.entry, original: text.slice(index, end) });
        index = end;
        plainStart = end;
      }
      if (plainStart < text.length) {
        segments.push({ type: "text", value: text.slice(plainStart) });
      }
      return segments;
    },
  };
}
