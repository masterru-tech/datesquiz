import type { Change, GameState, Question } from '../types';
import { COLUMNS, COSTS, questionAt } from '../lib/content';
import PlayerBar from './PlayerBar';

interface Props {
  state: GameState;
  changes: Change[];
  onOpen: (q: Question) => void;
  onFinish: () => void;
  onRemove: (index: number) => void;
}

/** Колонки 0–7 — темы, 8 — гибриды, 9 — «Колесо хаоса». */
function cellTone(col: number): string {
  if (col === 9) return 'from-[#8a1c2e] to-[#4a0d18] border-gold/60';
  if (col === 8) return 'from-[#12a88f] to-[#063f3a] border-emerald-200/70';
  return 'from-[#2363c4] to-[#0a2f6e] border-gold/70';
}

export default function Board({ state, changes, onOpen, onFinish, onRemove }: Props) {
  const played = new Set(state.played);
  const remaining = state.played.length;

  return (
    <div className="bg-festive ornament-bg relative z-10 flex h-full w-full flex-col gap-[0.8vh] px-[1.2vw] py-[1.2vh]">
      <header className="flex items-center justify-between pt-[1vh]">
        <div>
          <h1 className="font-display text-[min(2.3vw,4vh)] text-gold drop-shadow">Своя игра · Россия</h1>
          <p className="text-[min(1.2vw,2vh)] text-white/75">
            Сыграно {remaining} из {COSTS.length * COLUMNS.length}
          </p>
        </div>
        <button type="button" onClick={onFinish} className="btn-ghost text-[min(1.4vw,2.3vh)]">
          🏁 Завершить игру и показать итоги
        </button>
      </header>

      <PlayerBar
        players={state.players}
        scores={state.scores}
        current={state.current}
        changes={changes}
        onRemove={onRemove}
      />

      <div
        className="grid min-h-0 flex-1 gap-[0.5vh] gap-x-[0.5vw]"
        style={{
          gridTemplateColumns: `repeat(${COLUMNS.length}, minmax(0, 1fr))`,
          gridTemplateRows: `auto repeat(${COSTS.length}, minmax(0, 1fr))`,
        }}
      >
        {COLUMNS.map((c, ci) => (
          <div
            key={`h-${ci}`}
            className="flex items-center justify-center px-[0.2vw] text-center font-display leading-tight text-[min(1vw,1.7vh)] text-gold drop-shadow"
          >
            {c.short}
          </div>
        ))}

        {COSTS.map((cost, row) =>
          COLUMNS.map((_, col) => {
            const q = questionAt(col, row);
            const done = played.has(q.id);
            return (
              <button
                key={q.id}
                type="button"
                disabled={done || state.finished}
                onClick={() => onOpen(q)}
                aria-label={`${COLUMNS[col].title}, ${cost} баллов`}
                className={`relative flex items-center justify-center rounded-[1vh] border-[0.25vh] bg-gradient-to-br font-display text-[min(2.6vw,4.6vh)] text-white shadow-lg transition ${cellTone(col)} ${
                  done ? 'opacity-35 grayscale' : 'hover:scale-[1.03] hover:brightness-110 active:scale-95'
                }`}
              >
                <span>{cost}</span>
                {done && (
                  <span className="absolute right-[0.4vw] top-[0.2vh] text-[min(1.8vw,3vh)] text-emerald-300">✓</span>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
