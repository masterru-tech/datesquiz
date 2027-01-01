import { useEffect, useRef, useState } from 'react';
import type { GameState } from '../types';
import { DEFAULT_NAMES, MAX_PLAYERS, MIN_PLAYERS, TOTAL_CELLS } from '../lib/content';
import { sayReaction, stopVoice } from '../lib/voice';
import Host from './Host';

interface Props {
  saved: GameState | null;
  onStart: (players: string[]) => void;
  onContinue: () => void;
}

/** Поле игрока: id стабилен, поэтому имена соседей не сбрасываются при удалении. */
interface Entry {
  id: number;
  name: string;
  fallback: string;
}

export default function StartScreen({ saved, onStart, onContinue }: Props) {
  const nextId = useRef(DEFAULT_NAMES.length + 1);
  const [entries, setEntries] = useState<Entry[]>(() =>
    DEFAULT_NAMES.map((n, i) => ({ id: i + 1, name: n, fallback: n })),
  );

  useEffect(() => {
    sayReaction('welcome');
    return () => stopVoice();
  }, []);

  const update = (id: number, name: string) =>
    setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, name } : e)));

  const remove = (id: number) =>
    setEntries((prev) => (prev.length > MIN_PLAYERS ? prev.filter((e) => e.id !== id) : prev));

  const add = () =>
    setEntries((prev) => {
      if (prev.length >= MAX_PLAYERS) return prev;
      const id = nextId.current++;
      const fallback = `Игрок ${id}`;
      return [...prev, { id, name: fallback, fallback }];
    });

  const submit = () => {
    onStart(entries.map((e) => e.name.trim() || e.fallback));
  };

  const canRemove = entries.length > MIN_PLAYERS;
  const canAdd = entries.length < MAX_PLAYERS;

  return (
    <div className="bg-festive ornament-bg relative z-10 flex h-full w-full items-center justify-center overflow-hidden px-[3vw]">
      <div className="flex w-full max-w-[min(94vw,150vh)] items-center gap-[3vw]">
        <div className="hidden w-[28%] md:block">
          <Host className="h-[62vh] w-full" />
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-center gap-[2.6vh] rounded-[3vh] border-[0.4vh] border-gold/70 bg-black/25 p-[3.4vh_3vw] shadow-[0_0_60px_rgba(244,195,91,0.35)] backdrop-blur-sm">
          <h1 className="text-center font-display text-[min(5.6vw,10vh)] leading-none text-gold drop-shadow-[0_0_18px_rgba(244,195,91,0.6)]">
            Своя игра
          </h1>
          <p className="text-center font-body text-[min(1.8vw,3vh)] font-bold text-frost">
            Праздники · История · Культура · Факты России
          </p>

          <div className="grid w-full grid-cols-1 gap-[1.4vh] md:grid-cols-3 md:gap-[0.8vw]">
            {entries.map((e, i) => (
              <div key={e.id} className="flex min-w-0 flex-col gap-[0.6vh]">
                <span className="text-center font-body text-[min(1.3vw,2.2vh)] font-bold text-emerald-200">
                  Игрок {i + 1}
                </span>
                <div className="flex items-center gap-[0.5vw]">
                  <input
                    value={e.name}
                    maxLength={14}
                    aria-label={`Имя игрока ${i + 1}`}
                    onChange={(ev) => update(e.id, ev.target.value)}
                    className="min-w-0 flex-1 rounded-2xl border-[0.3vh] border-gold/60 bg-white/90 px-[0.8vw] py-[1.2vh] text-center font-display text-[min(1.8vw,3vh)] text-navy outline-none focus:border-gold focus:ring-[0.5vh] focus:ring-gold/50"
                  />
                  <button
                    type="button"
                    onClick={() => remove(e.id)}
                    disabled={!canRemove}
                    aria-label={`Удалить игрока ${i + 1}`}
                    title={canRemove ? 'Удалить игрока' : `Минимум ${MIN_PLAYERS} игрока`}
                    className="flex h-[min(3.4vw,5.6vh)] w-[min(3.4vw,5.6vh)] shrink-0 items-center justify-center rounded-full border-[0.3vh] border-rose-300/60 bg-[#7a1426] text-[min(1.6vw,2.6vh)] text-white hover:bg-[#a31d35] disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={add}
            disabled={!canAdd}
            className="btn-ghost text-[min(1.6vw,2.6vh)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            + Добавить игрока ({entries.length} из {MAX_PLAYERS})
          </button>

          <button type="button" className="btn-gold text-[min(3vw,5vh)]" onClick={submit}>
            🎁 Начать игру
          </button>

          {saved && (
            <button type="button" className="btn-ghost text-[min(1.6vw,2.6vh)]" onClick={onContinue}>
              ↩ Продолжить прошлую игру ({saved.played.length} из {TOTAL_CELLS})
            </button>
          )}

          <p className="text-center text-[min(1.3vw,2.2vh)] text-white/60">
            Чтобы звук работал, нажмите «Начать игру». Озвучку ведёт ведущий 🎙
          </p>
        </div>
      </div>
    </div>
  );
}
