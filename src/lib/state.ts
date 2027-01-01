import type { GameState } from '../types';
import { PLAYERS_COUNT, TOTAL_CELLS, nextPlayerIndex } from './content';

// v2: игроков стало 6. Старое сохранение с 5 игроками не загружается.
const STORAGE_KEY = 'datesquiz:game:v2';
const OLD_STORAGE_KEYS = ['datesquiz:game:v1'];

export type Action =
  | { type: 'start'; players: string[] }
  | { type: 'restore'; state: GameState }
  | { type: 'resolve'; id: string; scores: number[] }
  | { type: 'finish' }
  | { type: 'reset' };

export function reducer(state: GameState | null, action: Action): GameState | null {
  switch (action.type) {
    case 'start':
      return {
        players: action.players,
        scores: Array<number>(PLAYERS_COUNT).fill(0),
        played: [],
        current: 0,
        finished: false,
      };
    case 'restore':
      return action.state;
    case 'resolve': {
      if (!state || state.played.includes(action.id)) return state;
      const played = [...state.played, action.id];
      return {
        ...state,
        scores: action.scores,
        played,
        current: nextPlayerIndex(state.current),
        finished: played.length >= TOTAL_CELLS,
      };
    }
    case 'finish':
      return state ? { ...state, finished: true } : state;
    case 'reset':
      return null;
  }
}

/** Проверяем сохранение: число игроков и баллов должно совпадать с PLAYERS_COUNT. */
function isValidState(s: unknown): s is GameState {
  if (!s || typeof s !== 'object') return false;
  const g = s as GameState;
  return (
    Array.isArray(g.players) &&
    g.players.length === PLAYERS_COUNT &&
    Array.isArray(g.scores) &&
    g.scores.length === PLAYERS_COUNT &&
    g.scores.every((n) => typeof n === 'number') &&
    Array.isArray(g.played) &&
    typeof g.current === 'number' &&
    g.current >= 0 &&
    g.current < PLAYERS_COUNT &&
    typeof g.finished === 'boolean'
  );
}

export function loadState(): GameState | null {
  try {
    // Удаляем сохранения прежних версий (например, с 5 игроками)
    OLD_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isValidState(parsed)) return parsed;
    localStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

export function saveState(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* переполнение или приватный режим — игра продолжается в памяти */
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
