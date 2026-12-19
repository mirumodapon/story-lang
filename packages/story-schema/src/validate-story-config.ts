import { isPartOfSpeech } from "./part-of-speech";
import type {
  StoryConfig,
  VocabularyEntry,
  VocabularyExample,
  VocabularySense,
} from "./story-config";
import type { ValidationIssue, ValidationIssueCode } from "./validation-issue";

export type StoryConfigValidation =
  | {
      readonly ok: true;
      readonly config: StoryConfig;
      readonly warnings: readonly ValidationIssue[];
    }
  | { readonly ok: false; readonly errors: readonly ValidationIssue[] };

type Fields = Readonly<Record<string, unknown>>;

const LANGUAGE_TAG_PATTERN = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/;

class IssueCollector {
  readonly errors: ValidationIssue[] = [];
  readonly warnings: ValidationIssue[] = [];

  error(path: string, code: ValidationIssueCode): undefined {
    this.errors.push({ path, code });
    return undefined;
  }

  warn(path: string, code: ValidationIssueCode): void {
    this.warnings.push({ path, code });
  }
}

function isFields(value: unknown): value is Fields {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readRequiredString(
  fields: Fields,
  key: string,
  path: string,
  issues: IssueCollector,
): string | undefined {
  const value = fields[key];
  const fieldPath = `${path}${key}`;
  if (value === undefined) return issues.error(fieldPath, "missing");
  if (typeof value !== "string") return issues.error(fieldPath, "wrong-type");
  if (value.trim() === "") return issues.error(fieldPath, "empty");
  return value;
}

function readOptionalString(
  fields: Fields,
  key: string,
  path: string,
  issues: IssueCollector,
): string | undefined {
  const value = fields[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string") return issues.error(`${path}${key}`, "wrong-type");
  return value.trim() === "" ? undefined : value;
}

const PUBLISHED_PATTERN = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/;

function isCalendarDate(value: string): boolean {
  const match = PUBLISHED_PATTERN.exec(value);
  if (match === null) return false;
  const [, year = "", month = "01", day = "01"] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() === Number(month) - 1 &&
    date.getUTCDate() === Number(day)
  );
}

/** A malformed date only warns: the story still opens, it just sorts as undated. */
function readPublished(fields: Fields, issues: IssueCollector): string | undefined {
  const value = readOptionalString(fields, "published", "", issues);
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (isCalendarDate(trimmed)) return trimmed;
  issues.warn("published", "invalid-value");
  return undefined;
}

function readOptionalBoolean(
  fields: Fields,
  key: string,
  path: string,
  fallback: boolean,
  issues: IssueCollector,
): boolean {
  const value = fields[key];
  if (value === undefined) return fallback;
  if (typeof value !== "boolean") {
    issues.error(`${path}${key}`, "wrong-type");
    return fallback;
  }
  return value;
}

function readLanguage(fields: Fields, key: string, issues: IssueCollector): string | undefined {
  const value = readRequiredString(fields, key, "", issues);
  if (value === undefined) return undefined;
  if (!LANGUAGE_TAG_PATTERN.test(value)) return issues.error(key, "invalid-value");
  return value;
}

function readStringList(
  value: unknown,
  path: string,
  issues: IssueCollector,
): string[] | undefined {
  if (!Array.isArray(value)) return issues.error(path, "wrong-type");
  const items: string[] = [];
  for (const [index, item] of value.entries()) {
    if (typeof item !== "string") {
      issues.error(`${path}[${index}]`, "wrong-type");
    } else if (item.trim() === "") {
      issues.error(`${path}[${index}]`, "empty");
    } else {
      items.push(item);
    }
  }
  return items;
}

function readExamples(value: unknown, path: string, issues: IssueCollector): VocabularyExample[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    issues.error(path, "wrong-type");
    return [];
  }
  const examples: VocabularyExample[] = [];
  for (const [index, item] of value.entries()) {
    const itemPath = `${path}[${index}].`;
    if (!isFields(item)) {
      issues.error(`${path}[${index}]`, "not-object");
      continue;
    }
    const text = readRequiredString(item, "text", itemPath, issues);
    const translation = readOptionalString(item, "translation", itemPath, issues);
    if (text !== undefined) {
      examples.push(translation === undefined ? { text } : { text, translation });
    }
  }
  return examples;
}

function readSenses(value: unknown, path: string, issues: IssueCollector): VocabularySense[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    issues.error(path, "wrong-type");
    return [];
  }
  const senses: VocabularySense[] = [];
  for (const [index, item] of value.entries()) {
    const itemPath = `${path}[${index}]`;
    if (!isFields(item)) {
      issues.error(itemPath, "not-object");
      continue;
    }
    const meaning = readRequiredString(item, "meaning", `${itemPath}.`, issues);
    const examples = readExamples(item["examples"], `${itemPath}.examples`, issues);
    const partOfSpeech = item["partOfSpeech"];
    if (partOfSpeech === undefined) issues.error(`${itemPath}.partOfSpeech`, "missing");
    else if (!isPartOfSpeech(partOfSpeech)) {
      issues.error(`${itemPath}.partOfSpeech`, "invalid-value");
    }
    if (meaning !== undefined && isPartOfSpeech(partOfSpeech)) {
      senses.push({ partOfSpeech, meaning, examples });
    }
  }
  return senses;
}

function readEntry(
  value: unknown,
  path: string,
  issues: IssueCollector,
): VocabularyEntry | undefined {
  if (!isFields(value)) return issues.error(path, "not-object");
  const prefix = `${path}.`;
  const id = readRequiredString(value, "id", prefix, issues);
  const target = readRequiredString(value, "target", prefix, issues);
  const meaning = readRequiredString(value, "meaning", prefix, issues);
  const reading = readOptionalString(value, "reading", prefix, issues);
  const note = readOptionalString(value, "note", prefix, issues);
  const examples = readExamples(value["examples"], `${prefix}examples`, issues);
  const otherSenses = readSenses(value["otherSenses"], `${prefix}otherSenses`, issues);
  const caseSensitive = readOptionalBoolean(value, "caseSensitive", prefix, false, issues);
  const enabled = readOptionalBoolean(value, "enabled", prefix, true, issues);

  let match: string[] | undefined;
  if (value["match"] === undefined) {
    issues.error(`${prefix}match`, "missing");
  } else {
    match = readStringList(value["match"], `${prefix}match`, issues);
    if (match?.length === 0) match = issues.error(`${prefix}match`, "empty");
  }

  const partOfSpeech = value["partOfSpeech"];
  if (partOfSpeech === undefined) issues.error(`${prefix}partOfSpeech`, "missing");
  else if (!isPartOfSpeech(partOfSpeech)) issues.error(`${prefix}partOfSpeech`, "invalid-value");

  if (
    id === undefined ||
    target === undefined ||
    meaning === undefined ||
    match === undefined ||
    !isPartOfSpeech(partOfSpeech)
  ) {
    return undefined;
  }
  return {
    id,
    match,
    target,
    partOfSpeech,
    meaning,
    examples,
    otherSenses,
    caseSensitive,
    enabled,
    ...(reading === undefined ? {} : { reading }),
    ...(note === undefined ? {} : { note }),
  };
}

function readVocabulary(value: unknown, issues: IssueCollector): VocabularyEntry[] | undefined {
  if (value === undefined) return issues.error("vocabulary", "missing");
  if (!Array.isArray(value)) return issues.error("vocabulary", "wrong-type");

  const entries: VocabularyEntry[] = [];
  const seenIds = new Set<string>();
  const seenMatches = new Set<string>();
  for (const [index, item] of value.entries()) {
    const path = `vocabulary[${index}]`;
    const entry = readEntry(item, path, issues);
    if (entry === undefined) continue;
    if (seenIds.has(entry.id)) {
      issues.error(`${path}.id`, "duplicate-id");
      continue;
    }
    seenIds.add(entry.id);
    for (const form of entry.match) {
      const key = entry.caseSensitive ? form : form.toLowerCase();
      if (seenMatches.has(key)) issues.warn(`${path}.match`, "duplicate-match");
      seenMatches.add(key);
    }
    entries.push(entry);
  }
  return entries;
}

export function validateStoryConfig(input: unknown): StoryConfigValidation {
  const issues = new IssueCollector();
  if (!isFields(input)) {
    return { ok: false, errors: [{ path: "", code: "not-object" }] };
  }

  const title = readRequiredString(input, "title", "", issues);
  const author = readOptionalString(input, "author", "", issues);
  const description = readOptionalString(input, "description", "", issues);
  const published = readPublished(input, issues);
  const sourceLanguage = readLanguage(input, "sourceLanguage", issues);
  const targetLanguage = readLanguage(input, "targetLanguage", issues);
  const source = readRequiredString(input, "source", "", issues);
  const vocabulary = readVocabulary(input["vocabulary"], issues);
  const notes =
    input["notes"] === undefined ? [] : (readStringList(input["notes"], "notes", issues) ?? []);

  if (
    issues.errors.length > 0 ||
    title === undefined ||
    sourceLanguage === undefined ||
    targetLanguage === undefined ||
    source === undefined ||
    vocabulary === undefined
  ) {
    return { ok: false, errors: issues.errors };
  }
  return {
    ok: true,
    warnings: issues.warnings,
    config: {
      title,
      sourceLanguage,
      targetLanguage,
      source,
      vocabulary,
      notes,
      ...(author === undefined ? {} : { author }),
      ...(description === undefined ? {} : { description }),
      ...(published === undefined ? {} : { published }),
    },
  };
}
