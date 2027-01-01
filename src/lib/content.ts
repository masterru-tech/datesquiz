import data from '../data/questions.json';
import type { Question } from '../types';

export const BASE = import.meta.env.BASE_URL;
export const COLUMNS: { title: string; short: string }[] = data.columns;
export const COSTS: number[] = data.costs;
export const QUESTIONS = data.questions as unknown as Question[];
export const REACTIONS = data.reactions as Record<string, string>;
export const TOTAL_CELLS = QUESTIONS.length;
/** Состав по умолчанию на старте и допустимые границы (от 2 до 8 игроков). */
export const DEFAULT_PLAYERS_COUNT = 10;
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 10;
export const DEFAULT_NAMES = Array.from({ length: DEFAULT_PLAYERS_COUNT }, (_, i) => `Игрок ${i + 1}`);

export function questionAt(col: number, row: number): Question {
  const q = QUESTIONS.find((x) => x.col === col && x.row === row);
  if (!q) throw new Error(`Нет вопроса ${col}:${row}`);
  return q;
}

/** Следующий по кругу среди оставшихся игроков (n — текущее число игроков). */
export function nextPlayerIndex(i: number, n: number, dir: 1 | -1 = 1): number {
  return n > 0 ? (((i + dir) % n) + n) % n : 0;
}

export function addTo(scores: number[], idx: number, delta: number): number[] {
  return scores.map((s, i) => (i === idx ? s + delta : s));
}

export function swap(scores: number[], a: number, b: number): number[] {
  const c = [...scores];
  [c[a], c[b]] = [c[b], c[a]];
  return c;
}

/** Нормализация для проверки ответа: регистр, пробелы, знаки, ё→е. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[\s\-–—.,!?"«»'()„“”]/g, '');
}

export function matchesAccept(input: string, q: Question): boolean {
  if (!q.accept) return false;
  const n = normalize(input);
  if (!n) return false;
  return q.accept.some((a) => normalize(a) === n);
}

/** Версия озвучки: при смене MP3 увеличиваем, чтобы браузер не взял старые файлы из кэша. */
export const AUDIO_VERSION = '6';

export function audioUrl(key: string): string {
  return `${BASE}audio/${key}.mp3?v=${AUDIO_VERSION}`;
}

export function illustrationUrl(name: string): string {
  return `${BASE}assets/hybrids/${name}.svg`;
}
