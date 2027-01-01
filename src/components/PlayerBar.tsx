import type { Change } from '../types';

interface Props {
  players: string[];
  scores: number[];
  current: number;
  changes: Change[];
  onRemove: (index: number) => void;
}

export default function PlayerBar({ players, scores, current, changes, onRemove }: Props) {
  // До 5 игроков — одна строка; больше — две строки (компактная сетка для 10 карточек)
  const n = players.length;
  const cols = Math.max(1, n <= 5 ? n : Math.ceil(n / 2));
  return (
    <div
      className="grid gap-[0.5vw] gap-y-[0.8vh] pt-[1vh]"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {players.map((name, i) => {
        const active = i === current;
        return (
          <div
            key={`${name}-${i}`}
            className={`relative flex min-w-0 items-center justify-between gap-[0.5vw] rounded-2xl border-[0.4vh] px-[0.9vw] py-[0.9vh] transition ${
              active
                ? 'scale-[1.03] animate-glowPulse border-gold bg-gradient-to-br from-[#1b5a8f] to-[#0d3b3a]'
                : 'border-white/20 bg-white/10'
            }`}
          >
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label={`Исключить игрока ${name}`}
              title="Исключить игрока"
              className="absolute -right-[0.6vw] -top-[1.2vh] z-30 flex h-[min(2.4vw,3.8vh)] w-[min(2.4vw,3.8vh)] items-center justify-center rounded-full border-[0.2vh] border-white/50 bg-[#7a1426] text-[min(1.2vw,2vh)] leading-none text-white shadow-lg hover:bg-[#a31d35]"
            >
              ✕
            </button>
            <div className="min-w-0">
              <div className="truncate font-display text-[min(1.3vw,2.3vh)] leading-tight text-white">{name}</div>
              <div className="truncate text-[min(1vw,1.7vh)] text-white/70">{active ? '▶ Ходит сейчас' : 'Ожидает хода'}</div>
            </div>
            <div className="shrink-0 font-display text-[min(1.8vw,3.2vh)] tabular-nums text-gold">{scores[i]}</div>
            {changes
              .filter((c) => c.i === i)
              .map((c) => (
                <span
                  key={c.key}
                  className={`pointer-events-none absolute -top-[2.5vh] right-[1vw] z-20 whitespace-nowrap font-display text-[min(2.2vw,4vh)] animate-floatUp ${
                    c.d > 0 ? 'text-emerald-300' : 'text-rose-400'
                  }`}
                >
                  {c.d > 0 ? `+${c.d} баллов!` : `${c.d} баллов`}
                </span>
              ))}
          </div>
        );
      })}
    </div>
  );
}
