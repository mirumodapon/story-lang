const WORD_CHARACTER = /[\p{L}\p{N}\p{M}]/u;

const UNSPACED_SCRIPT =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;

function isSpacedWordCharacter(character: string): boolean {
  return WORD_CHARACTER.test(character) && !UNSPACED_SCRIPT.test(character);
}

export function codePointAt(text: string, index: number): string {
  const codePoint = text.codePointAt(index);
  return codePoint === undefined ? "" : String.fromCodePoint(codePoint);
}

function codePointBefore(text: string, index: number): string {
  if (index <= 0) return "";
  const previous = text.charCodeAt(index - 1);
  const isLowSurrogate = previous >= 0xdc00 && previous <= 0xdfff;
  return isLowSurrogate && index >= 2 ? text.slice(index - 2, index) : text.slice(index - 1, index);
}

export function hasWordBoundaries(text: string, start: number, end: number): boolean {
  const first = codePointAt(text, start);
  const last = codePointBefore(text, end);
  const before = codePointBefore(text, start);
  const after = codePointAt(text, end);
  const isStartBroken = isSpacedWordCharacter(first) && isSpacedWordCharacter(before);
  const isEndBroken = isSpacedWordCharacter(last) && isSpacedWordCharacter(after);
  return !isStartBroken && !isEndBroken;
}
