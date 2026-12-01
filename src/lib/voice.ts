/**
 * Voice cues for yoga (Phase 4, 2026-11-30): the phone's own speech voice reads short cues so people can follow with
 * their eyes closed. Off by default; the setting stays on this phone. Not every browser has a voice: then the toggle
 * is hidden.
 */
const VOICE_KEY = "rozfit-yoga-voice";
export { VOICE_KEY };

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
}

export function readVoice(): boolean { try { return window.localStorage.getItem(VOICE_KEY) === "1"; } catch { return false; } }
export function saveVoice(on: boolean): void {
  try { if (on) window.localStorage.setItem(VOICE_KEY, "1"); else window.localStorage.removeItem(VOICE_KEY); } catch { /* applies until reload */ }
}

/** Safari speaks only after speech was started from a tap: call this inside a tap (an empty line, not heard). */
export function primeSpeech(): void {
  if (!canSpeak()) return;
  try { window.speechSynthesis.speak(new window.SpeechSynthesisUtterance("")); } catch { /* no voice */ }
}

export function stopSpeaking(): void {
  if (!canSpeak()) return;
  try { window.speechSynthesis.cancel(); } catch { /* nothing to stop */ }
}

/** Says one line, replacing anything still being said. Prefers an English voice, a little slower than normal. */
export function speak(text: string): void {
  if (!canSpeak() || !text.trim()) return;
  try {
    const synth = window.speechSynthesis;
    // Only cancel what is actually playing: on iPhone a cancel() right before speak() can swallow the new line.
    if (synth.speaking || synth.pending) synth.cancel();
    const line = new window.SpeechSynthesisUtterance(text);
    const voice = synth.getVoices().find((item) => item.lang?.toLowerCase().startsWith("en"));
    if (voice) line.voice = voice;
    line.lang = voice?.lang ?? "en-US"; // iPhone often has no voice list yet; a full language tag still picks one
    line.rate = 0.9;
    synth.speak(line);
  } catch { /* no voice */ }
}
