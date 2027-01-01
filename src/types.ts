export type QType = 'choice' | 'input' | 'bonus' | 'chaos' | 'hybrid';

export type ChaosEvent =
  | 'trap'
  | 'redblue'
  | 'snowSwap'
  | 'leftSwap'
  | 'catBag'
  | 'hostMixup'
  | 'mirage';

export interface Question {
  id: string;
  col: number;
  row: number;
  cost: number;
  type: QType;
  text: string;
  options?: string[];
  answer?: string;
  accept?: string[];
  timer?: number;
  event?: ChaosEvent;
  title?: string;
  audio?: string;
  illustration?: string;
  parts?: string[];
}

export interface GameState {
  players: string[];
  scores: number[];
  played: string[];
  current: number;
  finished: boolean;
}

export interface Change {
  i: number;
  d: number;
  key: number;
}
