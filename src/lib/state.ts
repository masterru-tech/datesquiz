import type { GameState } from '../types';
import { PLAYERS_COUNT, TOTAL_CELLS, nextPlayerIndex } from './content';

const STORAGE_KEY = 'datesquiz:game:v1';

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

export function loadState(): GameState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GameState) : null;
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
