import { REACTIONS, audioUrl } from './content';

/**
 * Озвучка ведущей — единый менеджер (singleton).
 * 1) Предзаписанный MP3 из public/audio (HTMLAudioElement, playbackRate 1.0).
 * 2) Если файл не загрузился — window.speechSynthesis с женским русским голосом.
 * Перед каждым новым запуском предыдущая речь останавливается (pause, currentTime = 0,
 * speechSynthesis.cancel). Цепочки фраз идут только по onended. Токен защищает от
 * устаревших колбэков (в том числе при двойном запуске эффектов React StrictMode).
 */

type Listener = (speaking: boolean) => void;

const listeners = new Set<Listener>();
let audio: HTMLAudioElement | null = null;
let token = 0;

export function onSpeaking(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit(speaking: boolean): void {
  listeners.forEach((l) => l(speaking));
}

/** Полная остановка: делает устаревшими все ожидающие колбэки цепочек. */
export function stopVoice(): void {
  token += 1;
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.currentTime = 0;
    audio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  emit(false);
}

const FEMALE_NAMES = /Svetlana|Irina|Milena|Katya|Tatyana|Natasha|Светлан|Ирин|Милена|Катя|Татьян|Наташ|female|женск/i;

function pickRussianVoice(): SpeechSynthesisVoice | undefined {
  const ru = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ru'));
  return ru.find((v) => FEMALE_NAMES.test(v.name)) ?? ru[0];
}

function speakFallback(text: string, my: number, onEnd?: () => void): void {
  const done = () => {
    if (token !== my) return;
    emit(false);
    onEnd?.();
  };
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text) {
    done();
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ru-RU';
  const voice = pickRussianVoice();
  if (voice) utter.voice = voice;
  utter.pitch = 0.96;
  utter.rate = 0.95;
  utter.onstart = () => token === my && emit(true);
  utter.onend = done;
  utter.onerror = done;
  window.speechSynthesis.speak(utter);
}

function play(key: string, text: string, my: number, onEnd?: () => void): void {
  const el = new Audio(audioUrl(key));
  el.preload = 'auto';
  el.playbackRate = 1;
  audio = el;
  let fellBack = false;
  const fallback = () => {
    if (fellBack || token !== my) return;
    fellBack = true;
    if (audio === el) audio = null;
    speakFallback(text, my, onEnd);
  };
  el.onplaying = () => token === my && emit(true);
  el.onended = () => {
    if (token !== my) return;
    if (audio === el) audio = null;
    emit(false);
    onEnd?.();
  };
  el.onerror = fallback;
  el.play().catch(fallback);
}

/** Одна реплика; onEnd вызывается только если её не перебили. */
export function speakKey(key: string, text: string, onEnd?: () => void): void {
  stopVoice();
  play(key, text, token, onEnd);
}

/** Цепочка реплик: следующая стартует только по окончании предыдущей. */
export function playChain(items: [string, string][]): void {
  stopVoice();
  const my = token;
  const step = (i: number) => {
    if (token !== my || i >= items.length) return;
    play(items[i][0], items[i][1], my, () => step(i + 1));
  };
  step(0);
}

export function sayReaction(key: string): void {
  speakKey(`react-${key}`, REACTIONS[key] ?? '');
}
