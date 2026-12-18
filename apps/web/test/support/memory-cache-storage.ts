type CacheKey = RequestInfo | URL | { readonly url: string };

function keyOf(request: CacheKey): string {
  return typeof request === "object" && "url" in request ? request.url : String(request);
}

class MemoryCache {
  readonly entries = new Map<string, Response>();

  async match(request: CacheKey): Promise<Response | undefined> {
    return this.entries.get(keyOf(request))?.clone();
  }

  async put(request: CacheKey, response: Response): Promise<void> {
    this.entries.set(keyOf(request), response);
  }

  async delete(request: CacheKey): Promise<boolean> {
    return this.entries.delete(keyOf(request));
  }

  async keys(): Promise<readonly { readonly url: string }[]> {
    return [...this.entries.keys()].map((url) => ({ url }));
  }
}

export class MemoryCacheStorage {
  readonly caches = new Map<string, MemoryCache>();

  async open(name: string): Promise<MemoryCache> {
    let cache = this.caches.get(name);
    if (cache === undefined) {
      cache = new MemoryCache();
      this.caches.set(name, cache);
    }
    return cache;
  }

  urls(name: string): string[] {
    return [...(this.caches.get(name)?.entries.keys() ?? [])].toSorted();
  }

  asCacheStorage(): CacheStorage {
    return this as unknown as CacheStorage;
  }
}

export function fakeFetcher(files: Readonly<Record<string, string>>, isOnline = { value: true }) {
  return async (url: string): Promise<Response> => {
    if (!isOnline.value) throw new TypeError("Failed to fetch");
    const body = files[url];
    return body === undefined ? new Response(null, { status: 404 }) : new Response(body);
  };
}
