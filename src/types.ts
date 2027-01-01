export type QType = 'choice' | 'input' | 'bonus' | 'chaos' | 'hybrid';

export type ChaosEvent =
  | 'coin'
  | 'swapRight'
  | 'debt'
  | 'luxury'
  | 'catBag'
  | 'hand'
  | 'reverse'
  | 'boxes'
  | 'fate'
  | 'mirage';

export type Dir = 1 | -1;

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
  dir: Dir;
  finished: boolean;
}

export interface Change {
  i: number;
  d: number;
  key: number;
}
