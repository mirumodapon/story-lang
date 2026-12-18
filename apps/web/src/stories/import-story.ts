import type { ImportedStory } from "./imported-story";
import { chooseStoryId, readStoryFolder, type PickedFile, type StoryFolderProblem } from "./read-story-folder";

export type ImportResult =
  | { readonly ok: true; readonly story: ImportedStory }
  | { readonly ok: false; readonly problem: StoryFolderProblem };

export function prepareImport(
  picked: readonly PickedFile[],
  takenIds: ReadonlySet<string>,
  importedAt: Date,
): ImportResult {
  const folder = readStoryFolder(picked);
  if (!folder.ok) return folder;
  const id = chooseStoryId(folder.folderName, takenIds);
  return {
    ok: true,
    story: { id, config: folder.config, files: folder.files, importedAt: importedAt.toISOString() },
  };
}

export async function readPickedFiles(files: Iterable<File>): Promise<PickedFile[]> {
  return Promise.all(
    Array.from(files, async (file) => ({
      path: file.webkitRelativePath || file.name,
      bytes: new Uint8Array(await file.arrayBuffer()),
    })),
  );
}
