import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
  type PrecacheEntry,
} from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";

import { STORY_DOWNLOAD_CACHE, storyFilesPathPrefix } from "./offline/story-downloads";

declare const self: ServiceWorkerGlobalScope & {
  readonly __WB_MANIFEST: readonly (PrecacheEntry | string)[];
};

// oxlint-disable-next-line no-underscore-dangle -- the name the manifest injector looks for
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html")));

const storyPrefix = storyFilesPathPrefix(self.registration.scope);

// Story files come from the cache only if the reader downloaded the story; nothing is cached here.
registerRoute(
  ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith(storyPrefix),
  async ({ request }) =>
    (await caches.match(request, { cacheName: STORY_DOWNLOAD_CACHE })) ?? fetch(request),
);

self.addEventListener("message", (event) => {
  if (typeof event.data === "object" && event.data?.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});
