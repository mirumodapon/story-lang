import { createContext, use } from "react";

/** When true, swapped words show their original text instead of the target language. */
export const ShowOriginalContext = createContext(false);

export function useShowOriginal(): boolean {
  return use(ShowOriginalContext);
}
