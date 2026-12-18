const STORY_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidStoryId(value: string): boolean {
  return STORY_ID_PATTERN.test(value);
}
