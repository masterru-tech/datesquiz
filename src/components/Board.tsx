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

function cellTone(col: number): string {
  if (col === 7) return 'from-[#8a1c2e] to-[#4a0d18] border-gold/60';
  if (col === 8) return 'from-[#12a88f] to-[#063f3a] border-emerald-200/70';
  return 'from-[#2363c4] to-[#0a2f6e] border-gold/70';
}

export default function Board({ state, changes, onOpen, onFinish, onRemove }: Props) {
  const played = new Set(state.played);
  const remaining = state.played.length;

  return (
    <div className="bg-festive ornament-bg relative z-10 flex h-full w-full flex-col gap-[1vh] px-[1.2vw] py-[1.2vh]">
      <header className="flex items-center justify-between pt-[1.6vh]">
        <div>
          <h1 className="font-display text-[min(2.6vw,4.6vh)] text-gold drop-shadow">Своя игра · Россия праздничная</h1>
          <p className="text-[min(1.3vw,2.2vh)] text-white/75">
            Сыграно {remaining} из {COSTS.length * COLUMNS.length}
          </p>
        </div>
        <button
          type="button"
          onClick={onFinish}
          className="btn-ghost text-[min(1.5vw,2.4vh)]"
        >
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
        className="grid min-h-0 flex-1 gap-[0.6vh] gap-x-[0.6vw]"
        style={{
          gridTemplateColumns: 'repeat(9, minmax(0, 1fr))',
          gridTemplateRows: 'auto repeat(7, minmax(0, 1fr))',
        }}
      >
        {COLUMNS.map((c, ci) => (
          <div
            key={`h-${ci}`}
            className="flex items-center justify-center px-[0.4vw] text-center font-display leading-tight text-[min(1.2vw,2vh)] text-gold drop-shadow"
          >
            {c.title}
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
                className={`relative flex items-center justify-center rounded-[1.2vh] border-[0.3vh] bg-gradient-to-br font-display text-[min(3.6vw,6.2vh)] text-white shadow-lg transition ${cellTone(col)} ${
                  done ? 'opacity-35 grayscale' : 'hover:scale-[1.03] hover:brightness-110 active:scale-95'
                }`}
              >
                {q.event === 'trap' ? (
                  <span className="flex h-full w-full flex-col items-center justify-center gap-[0.4vh] px-[0.4vw] leading-none">
                    <span className="absolute left-[0.6vw] top-[0.4vh] text-[min(1.3vw,2.2vh)] opacity-80">{cost}</span>
                    <span className="text-center font-display text-[min(1.55vw,2.7vh)] leading-[1.05] text-gold drop-shadow-[0_0_6px_rgba(244,195,91,0.7)]">
                      НЕ ОТКРЫВАТЬ!
                    </span>
                  </span>
                ) : (
                  <span>{cost}</span>
                )}
                {done && (
                  <span className="absolute right-[0.6vw] top-[0.4vh] text-[min(2.2vw,3.6vh)] text-emerald-300">✓</span>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
