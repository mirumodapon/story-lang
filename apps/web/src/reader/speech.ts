export interface Speech {
  /** Calls `onEnd` once the text has been spoken, interrupted or failed. */
  speak(text: string, language: string, onEnd: () => void): void;
  cancel(): void;
}

const LEARNER_RATE = 0.9;

export function pickVoice(
  voices: readonly SpeechSynthesisVoice[],
  language: string,
): SpeechSynthesisVoice | undefined {
  const wanted = language.toLowerCase();
  const primary = wanted.split("-")[0];
  return (
    voices.find((voice) => voice.lang.toLowerCase() === wanted) ??
    voices.find((voice) => voice.lang.toLowerCase().split(/[-_]/)[0] === primary)
  );
}

export function browserSpeech(): Speech | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return undefined;
  const synthesis = window.speechSynthesis;
  return {
    speak(text, language, onEnd) {
      synthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = LEARNER_RATE;
      const voice = pickVoice(synthesis.getVoices(), language);
      if (voice !== undefined) utterance.voice = voice;
      utterance.addEventListener("end", onEnd);
      utterance.addEventListener("error", onEnd);
      synthesis.speak(utterance);
    },
    cancel() {
      synthesis.cancel();
    },
  };
}
