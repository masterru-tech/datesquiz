import type { Change } from '../types';

interface Props {
  players: string[];
  scores: number[];
  current: number;
  changes: Change[];
}

export default function PlayerBar({ players, scores, current, changes }: Props) {
  return (
    <div className="grid grid-cols-6 gap-[0.8vw] pt-[1vh]">
      {players.map((name, i) => {
        const active = i === current;
        return (
          <div
            key={i}
            className={`relative flex items-center justify-between gap-[0.6vw] rounded-2xl border-[0.4vh] px-[1.2vw] py-[1vh] transition ${
              active
                ? 'scale-[1.03] animate-glowPulse border-gold bg-gradient-to-br from-[#1b5a8f] to-[#0d3b3a]'
                : 'border-white/20 bg-white/10'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate font-display text-[min(1.6vw,2.9vh)] leading-tight text-white">{name}</div>
              <div className="text-[min(1.1vw,1.8vh)] text-white/70">{active ? '▶ Ходит сейчас' : `Игрок ${i + 1}`}</div>
            </div>
            <div className="shrink-0 font-display text-[min(2.2vw,3.8vh)] tabular-nums text-gold">{scores[i]}</div>
            {changes
              .filter((c) => c.i === i)
              .map((c) => (
                <span
                  key={c.key}
                  className={`pointer-events-none absolute -top-[2.5vh] right-[1vw] z-20 whitespace-nowrap font-display text-[min(2.4vw,4vh)] animate-floatUp ${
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
