import { useSyncExternalStore } from 'react';

/** Thin wrapper over the browser's built-in speech engine: free, offline-capable, no API key. */
export const isSpeechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string, lang = 'en-IN') {
  if (!isSpeechSupported()) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}

/** SSR-safe: false on the server and during hydration, then the real answer. */
export function useSpeechSupported() {
  return useSyncExternalStore(() => () => {}, isSpeechSupported, () => false);
}
