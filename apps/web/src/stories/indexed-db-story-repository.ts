import type { ImportedStory, ImportedStoryRepository } from "./imported-story";

const DATABASE_NAME = "ai-story";
const DATABASE_VERSION = 1;
const STORE_NAME = "imported-stories";

function promisify<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
  });
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  const request = factory.open(DATABASE_NAME, DATABASE_VERSION);
  request.addEventListener("upgradeneeded", () => {
    request.result.createObjectStore(STORE_NAME, { keyPath: "id" });
  });
  return promisify(request);
}

export class IndexedDbStoryRepository implements ImportedStoryRepository {
  private database: Promise<IDBDatabase> | undefined;

  constructor(private readonly factory: IDBFactory) {}

  private async store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    this.database ??= openDatabase(this.factory);
    return (await this.database).transaction(STORE_NAME, mode).objectStore(STORE_NAME);
  }

  async list(): Promise<ImportedStory[]> {
    return promisify((await this.store("readonly")).getAll() as IDBRequest<ImportedStory[]>);
  }

  async put(story: ImportedStory): Promise<void> {
    await promisify((await this.store("readwrite")).put(story));
  }

  async remove(id: string): Promise<void> {
    await promisify((await this.store("readwrite")).delete(id));
  }
}
