import { useEffect, useState } from 'react';
import type { GameState } from '../types';
import { DEFAULT_NAMES } from '../lib/content';
import { sayReaction, stopVoice } from '../lib/voice';
import DedMoroz from './DedMoroz';
import Garland from './Garland';

interface Props {
  saved: GameState | null;
  onStart: (players: string[]) => void;
  onContinue: () => void;
}

export default function StartScreen({ saved, onStart, onContinue }: Props) {
  const [names, setNames] = useState<string[]>(DEFAULT_NAMES);

  useEffect(() => {
    sayReaction('welcome');
    return () => stopVoice();
  }, []);

  const submit = () => {
    onStart(names.map((n, i) => n.trim() || DEFAULT_NAMES[i]));
  };

  return (
    <div className="bg-festive winter-pattern relative z-10 flex h-full w-full items-center justify-center overflow-hidden px-[3vw]">
      <Garland position="top" />
      <Garland position="bottom" />

      <div className="flex w-full max-w-[min(94vw,150vh)] items-center gap-[3vw]">
        <div className="hidden w-[28%] md:block">
          <DedMoroz className="h-[62vh] w-full" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-[3vh] rounded-[3vh] border-[0.4vh] border-gold/70 bg-black/25 p-[4vh_3vw] shadow-[0_0_60px_rgba(244,195,91,0.35)] backdrop-blur-sm">
          <h1 className="text-center font-display text-[min(5.6vw,10vh)] leading-none text-gold drop-shadow-[0_0_18px_rgba(244,195,91,0.6)]">
            Своя игра
          </h1>
          <p className="text-center font-body text-[min(1.8vw,3vh)] font-bold text-frost">
            Праздники · История · Культура · Факты России
          </p>

          <div className="grid w-full grid-cols-1 gap-[1.6vh] md:grid-cols-5 md:gap-[0.8vw]">
            {names.map((name, i) => (
              <label key={i} className="flex flex-col gap-[0.8vh]">
                <span className="text-center font-body text-[min(1.3vw,2.2vh)] font-bold text-emerald-200">
                  Игрок {i + 1}
                </span>
                <input
                  value={name}
                  maxLength={14}
                  onChange={(e) => {
                    const v = e.target.value;
                    setNames((prev) => prev.map((x, j) => (j === i ? v : x)));
                  }}
                  className="w-full rounded-2xl border-[0.3vh] border-gold/60 bg-white/90 px-[0.8vw] py-[1.4vh] text-center font-display text-[min(1.8vw,3vh)] text-navy outline-none focus:border-gold focus:ring-[0.5vh] focus:ring-gold/50"
                />
              </label>
            ))}
          </div>

          <button type="button" className="btn-gold text-[min(3vw,5vh)]" onClick={submit}>
            🎁 Начать игру
          </button>

          {saved && (
            <button type="button" className="btn-ghost text-[min(1.6vw,2.6vh)]" onClick={onContinue}>
              ↩ Продолжить прошлую игру ({saved.played.length} из 63)
            </button>
          )}

          <p className="text-center text-[min(1.3vw,2.2vh)] text-white/60">
            Чтобы звук работал, нажмите «Начать игру». Озвучку ведёт Дед Мороз 🎅
          </p>
        </div>
      </div>
    </div>
  );
}
