import type { Dir, GameState } from '../types';
import { MAX_PLAYERS, TOTAL_CELLS, nextPlayerIndex } from './content';

// v4: 10 колонок × 10 рядов, до 10 игроков, направление хода.
// Сохранения прежних версий (v1–v3) удаляются.
const STORAGE_KEY = 'datesquiz:game:v4';
const OLD_STORAGE_KEYS = ['datesquiz:game:v1', 'datesquiz:game:v2', 'datesquiz:game:v3'];

export type Action =
  | { type: 'start'; players: string[] }
  | { type: 'restore'; state: GameState }
  | { type: 'resolve'; id: string; scores: number[]; dir?: Dir }
  | { type: 'remove'; index: number }
  | { type: 'finish' }
  | { type: 'reset' };

export function reducer(state: GameState | null, action: Action): GameState | null {
  switch (action.type) {
    case 'start':
      return {
        players: action.players,
        scores: action.players.map(() => 0),
        played: [],
        current: 0,
        dir: 1,
        finished: false,
      };
    case 'restore':
      return action.state;
    case 'resolve': {
      if (!state || state.played.includes(action.id)) return state;
      const played = [...state.played, action.id];
      const dir = action.dir ?? state.dir;
      return {
        ...state,
        scores: action.scores,
        played,
        dir,
        current: nextPlayerIndex(state.current, state.players.length, dir),
        finished: played.length >= TOTAL_CELLS,
      };
    }
    case 'remove': {
      if (!state || action.index < 0 || action.index >= state.players.length) return state;
      const r = action.index;
      const n = state.players.length - 1;
      const cur = state.current;
      // Удалён кто-то до текущего — индекс сдвигается; удалён текущий — ход достаётся следующему
      let current = cur;
      if (r < cur) current = cur - 1;
      else if (r === cur && cur >= n) current = 0;
      if (n === 0) current = 0;
      return {
        ...state,
        players: state.players.filter((_, i) => i !== r),
        scores: state.scores.filter((_, i) => i !== r),
        current,
        finished: state.finished || n === 0,
      };
    }
    case 'finish':
      return state ? { ...state, finished: true } : state;
    case 'reset':
      return null;
  }
}

/** Проверка сохранения: состав 0..MAX_PLAYERS, баллы совпадают, индекс хода и направление корректны. */
function isValidState(s: unknown): s is GameState {
  if (!s || typeof s !== 'object') return false;
  const g = s as GameState;
  const n = Array.isArray(g.players) ? g.players.length : -1;
  return (
    n >= 0 &&
    n <= MAX_PLAYERS &&
    g.players.every((p) => typeof p === 'string') &&
    Array.isArray(g.scores) &&
    g.scores.length === n &&
    g.scores.every((x) => typeof x === 'number') &&
    Array.isArray(g.played) &&
    typeof g.current === 'number' &&
    g.current >= 0 &&
    (n === 0 ? g.current === 0 : g.current < n) &&
    (g.dir === 1 || g.dir === -1) &&
    typeof g.finished === 'boolean'
  );
}

export function loadState(): GameState | null {
  try {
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
