import { REACTIONS, audioUrl } from './content';

/**
 * Озвучка ведущего.
 * 1) Предзаписанный MP3 из public/audio (HTMLAudioElement, playbackRate 1.0).
 * 2) Если файл не загрузился — window.speechSynthesis с лучшим русским голосом,
 *    pitch 1.0, rate 1.0 (обычная скорость, без искажения тона).
 */

type Listener = (speaking: boolean) => void;

const listeners = new Set<Listener>();
let current: HTMLAudioElement | null = null;

export function onSpeaking(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(speaking: boolean): void {
  listeners.forEach((l) => l(speaking));
}

export function stopVoice(): void {
  if (current) {
    current.onended = null;
    current.onerror = null;
    current.pause();
    current = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  emit(false);
}

function pickRussianVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('ru'));
  const preferred = [/Svetlana|Irina|Светлан|Ирин/i, /Natural/i, /Google русский/i];
  for (const rx of preferred) {
    const found = voices.find((v) => rx.test(v.name));
    if (found) return found;
  }
  return voices[0];
}

export function speakFallback(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    emit(false);
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ru-RU';
  const voice = pickRussianVoice();
  if (voice) utter.voice = voice;
  utter.pitch = 1;
  utter.rate = 1;
  utter.volume = 1;
  utter.onstart = () => emit(true);
  utter.onend = () => emit(false);
  utter.onerror = () => emit(false);
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

export function speakKey(key: string, fallbackText: string): void {
  stopVoice();
  const el = new Audio(audioUrl(key));
  el.preload = 'auto';
  el.playbackRate = 1;
  current = el;
  let fellBack = false;
  const fallback = () => {
    if (fellBack) return;
    fellBack = true;
    if (current === el) current = null;
    speakFallback(fallbackText);
  };
  el.onplaying = () => emit(true);
  el.onended = () => {
    if (current === el) current = null;
    emit(false);
  };
  el.onerror = fallback;
  el.play().catch(fallback);
}

export function sayReaction(key: string): void {
  speakKey(`react-${key}`, REACTIONS[key] ?? '');
}
