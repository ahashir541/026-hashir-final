import { useEffect, useRef, useState } from "react";

type Recognition = {
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

export const languages = [["en-US", "English"], ["ur-PK", "Urdu"], ["hi-IN", "Hindi"]];

/** Listens for one sentence with the browser's speech recognition. */
export function useMic(onText: (text: string) => void, onError: (message: string) => void) {
  const recognition = useRef<Recognition | null>(null);
  const [listening, setListening] = useState(false);
  useEffect(() => () => recognition.current?.abort(), []);

  function toggle(language: string) {
    if (listening) return recognition.current?.stop();
    const w = window as unknown as SpeechWindow;
    const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Speech) return onError("Voice input needs Chrome or Edge. You can still type.");
    window.speechSynthesis?.cancel();
    const mic = new Speech();
    mic.lang = language;
    mic.onresult = (e) => onText(e.results[0][0].transcript);
    mic.onerror = (e) => { if (e.error !== "aborted") onError(e.error === "not-allowed" ? "Allow the microphone in your browser, then try again." : "I could not hear that. Try again."); };
    mic.onend = () => setListening(false);
    recognition.current = mic;
    onError("");
    setListening(true);
    mic.start();
  }
  return { listening, toggle };
}
