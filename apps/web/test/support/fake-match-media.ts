export function installMatchMedia(matchingQueries: readonly string[]): void {
  window.matchMedia = (query: string): MediaQueryList =>
    ({
      matches: matchingQueries.includes(query),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
