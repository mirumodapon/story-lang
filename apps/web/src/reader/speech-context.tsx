import { createContext, use, type ReactNode } from "react";

import { browserSpeech, type Speech } from "./speech";

const SpeechContext = createContext<Speech | undefined>(browserSpeech());

export function SpeechProvider({
  speech,
  children,
}: {
  readonly speech: Speech | undefined;
  readonly children: ReactNode;
}) {
  return <SpeechContext value={speech}>{children}</SpeechContext>;
}

export function useSpeech(): Speech | undefined {
  return use(SpeechContext);
}
