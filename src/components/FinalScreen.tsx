import { useEffect } from 'react';
import { fanfare } from '../lib/sfx';
import { sayReaction, stopVoice } from '../lib/voice';
import Confetti from './Confetti';
import Host from './Host';

interface Props {
  players: string[];
  scores: number[];
  onNewGame: () => void;
}

export default function FinalScreen({ players, scores, onNewGame }: Props) {
  const ranking = players
    .map((name, i) => ({ name, score: scores[i], i }))
    .sort((a, b) => b.score - a.score);
  const [first, second, third] = ranking;
  const tie = ranking.length > 1 && ranking[0].score === ranking[1].score;
  const empty = ranking.length === 0;

  useEffect(() => {
    fanfare();
    sayReaction('final');
    return () => stopVoice();
  }, []);

  // Пьедестал: второе место слева, первое — в центре, третье — справа
  // Пьедестал только из реально оставшихся игроков
  const podium = [
    { p: second, place: 2, h: 'h-[30vh]', color: 'from-[#d9e2ec] to-[#8795a5]' },
    { p: first, place: 1, h: 'h-[40vh]', color: 'from-[#ffe08a] to-[#d99a2b]' },
    { p: third, place: 3, h: 'h-[23vh]', color: 'from-[#e9a871] to-[#9c5b2a]' },
  ].filter((x) => x.p);

  return (
    <div className="bg-festive ornament-bg relative z-10 flex h-full w-full flex-col items-center gap-[2vh] overflow-hidden px-[2vw] py-[2vh]">
      <Confetti />

      <h1 className="pt-[2vh] text-center font-display text-[min(3.6vw,6vh)] text-gold drop-shadow-lg">
        🏆 Итоги игры «Своя игра»
      </h1>

      <div className="flex w-full flex-1 items-end justify-center gap-[2vw] min-h-0">
        <div className="hidden w-[20%] lg:block">
          <Host className="h-[40vh] w-full" />
        </div>

        <div className="flex items-end gap-[1.2vw]">
          {podium.map(({ p, place, h, color }) => (
            <div key={place} className="flex w-[min(20vw,26vh)] flex-col items-center">
              <div className="mb-[1vh] text-center">
                <div className="font-display text-[min(2.4vw,4vh)] text-white">{p?.name}</div>
                <div className="font-display text-[min(3vw,5vh)] text-gold tabular-nums">{p?.score}</div>
              </div>
              <div
                className={`${h} flex w-full items-start justify-center rounded-t-2xl bg-gradient-to-b ${color} pt-[1.5vh] font-display text-[min(5vw,9vh)] text-navy shadow-2xl`}
              >
                {place}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="w-[min(70vw,120vh)] rounded-3xl bg-black/35 p-[2vh] text-[min(2vw,3.4vh)]">
        {empty ? (
          <p className="mb-[1vh] text-center font-display text-gold">Все игроки исключены из игры.</p>
        ) : tie ? (
          <p className="mb-[1vh] text-center font-display text-gold">Ничья на первом месте! Все молодцы!</p>
        ) : (
          <p className="mb-[1vh] text-center font-display text-gold">Победитель: {first.name}! 🎉</p>
        )}
        <table className="w-full text-white">
          <thead>
            <tr className="text-white/70">
              <th className="py-[0.6vh] text-left">Место</th>
              <th className="text-left">Игрок</th>
              <th className="text-right">Баллы</th>
            </tr>
          </thead>
          <tbody>
            {ranking.map((r, idx) => (
              <tr key={r.i} className="border-t border-white/10">
                <td className="py-[0.6vh]">{idx + 1}</td>
                <td>{r.name}</td>
                <td className="text-right font-bold tabular-nums text-gold">{r.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button type="button" className="btn-gold mb-[1vh] text-[min(2.2vw,3.6vh)]" onClick={onNewGame}>
        🎄 Новая игра
      </button>
    </div>
  );
}
