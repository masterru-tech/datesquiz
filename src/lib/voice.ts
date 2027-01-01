import { REACTIONS, audioUrl } from './content';

/**
 * Озвучка ведущего.
 * 1) Предзаписанный MP3 из public/audio (HTMLAudioElement, playbackRate 1.0).
 * 2) Если файл не загрузился — window.speechSynthesis с лучшим русским голосом,
 *    только мужской голос (Dmitry / Pavel / Yuri / Artem), pitch 0.8, rate 1.0.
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

/** Мужские русские голоса системы: Dmitry, Pavel, Yuri, Artem и т.п. */
const MALE_NAMES = /Dmitry|Dmitri|Pavel|Yuri|Artem|Maxim|Ivan|Дмитр|Павел|Юрий|Артем|Артём|Максим|Иван/i;
/** Женские голоса отсеиваются явно, даже если их имя стоит рядом с мужским. */
const FEMALE_NAMES = /Svetlana|Irina|Elena|Milena|Katya|Tatyana|Natasha|Светлан|Ирин|Елена|Милена|Катя|Татьян|Наташ|female|женск/i;

function pickMaleRussianVoice(): SpeechSynthesisVoice | undefined {
  const ru = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('ru') && !FEMALE_NAMES.test(v.name));
  return ru.find((v) => MALE_NAMES.test(v.name));
}

export function speakFallback(text: string): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    emit(false);
    return;
  }
  const voice = pickMaleRussianVoice();
  // Мужского русского голоса нет — ничего не озвучиваем синтезом (остаются MP3 из public/audio)
  if (!voice) {
    emit(false);
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'ru-RU';
  utter.voice = voice;
  utter.pitch = 0.8;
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
