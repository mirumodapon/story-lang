import { IconVolume } from "@tabler/icons-react";
import { useEffect, useState, type ReactNode } from "react";

import { useSpeech } from "./speech-context";

export function useSpeakable(text: string, language: string) {
  const speech = useSpeech();
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => () => speech?.cancel(), [speech]);

  if (speech === undefined) return undefined;
  return {
    isSpeaking,
    speak: () => {
      setIsSpeaking(true);
      speech.speak(text, language, () => setIsSpeaking(false));
    },
  };
}

/** A button that reads `text` aloud; renders `fallback` when the browser cannot speak. */
export function SpeakButton({
  text,
  language,
  label,
  className,
  children,
  fallback = null,
}: {
  readonly text: string;
  readonly language: string;
  readonly label: string;
  readonly className: string;
  readonly children?: ReactNode;
  readonly fallback?: ReactNode;
}) {
  const speakable = useSpeakable(text, language);
  if (speakable === undefined) return fallback;
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      data-speaking={speakable.isSpeaking}
      onClick={speakable.speak}
    >
      {children}
      <IconVolume className="speak-icon size-6 shrink-0" stroke={1.75} aria-hidden="true" />
    </button>
  );
}
