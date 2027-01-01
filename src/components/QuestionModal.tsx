import { useEffect, useState } from 'react';
import type { Question } from '../types';
import { COLUMNS, addTo, illustrationUrl, nextPlayerIndex } from '../lib/content';
import { sayReaction, speakKey } from '../lib/voice';
import { buzz, click, fanfare } from '../lib/sfx';
import Host from './Host';
import Motes from './Motes';

interface Props {
  q: Question;
  players: string[];
  current: number;
  scores: number[];
  onResolve: (scores: number[]) => void;
}

/** Пауза после решения: даём прозвучать реакции и показать «+X баллов» на поле. */
const RESOLVE_DELAY_MS = 1800;

export default function QuestionModal({ q, players, current, scores, onResolve }: Props) {
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [timeLeft, setTimeLeft] = useState(q.timer ?? 0);
  const [timerOn, setTimerOn] = useState(false);

  useEffect(() => {
    speakKey(q.id, q.text);
  }, [q.id, q.text]);

  useEffect(() => {
    if (!timerOn || revealed) return;
    if (timeLeft <= 0) {
      buzz();
      setTimerOn(false);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [timerOn, timeLeft, revealed]);

  /** Шаг 1: игрок дал ответ (или нажал «Показать ответ») — показываем правильный. */
  const reveal = () => {
    if (revealed) return;
    click();
    setTimerOn(false);
    setRevealed(true);
  };

  /** Шаг 2: компания решает — баллы меняются только здесь. */
  const decide = (ok: boolean) => {
    if (verdict !== null) return;
    setVerdict(ok);
    setTimerOn(false);
    if (ok) {
      fanfare();
      sayReaction(q.type === 'bonus' ? 'bonusDone' : 'correct');
    } else {
      buzz();
      sayReaction('wrong');
    }
    window.setTimeout(() => onResolve(addTo(scores, current, ok ? q.cost : 0)), RESOLVE_DELAY_MS);
  };

  const onPick = (opt: string) => {
    if (revealed) return;
    setPicked(opt);
    reveal();
  };

  const startTimer = () => {
    click();
    setTimerOn(true);
  };

  const timerUsed = q.type === 'bonus' && (timerOn || timeLeft !== (q.timer ?? 0));
  const decided = verdict !== null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#01080f]/80 p-[2vh] backdrop-blur-sm">
      <div className="frame-festive bg-festive relative flex h-[94vh] w-[min(96vw,176vh)] flex-col overflow-hidden rounded-[3vh] border-[0.5vh] border-gold">
        <Motes local count={50} />

        <div className="relative z-10 flex items-center justify-between px-[2.5vw] pt-[2vh]">
          <div className="font-display text-[min(2.2vw,3.6vh)] text-gold drop-shadow">
            {COLUMNS[q.col].title}
          </div>
          <div className="rounded-2xl bg-gold px-[1.6vw] py-[0.6vh] font-display text-[min(2.8vw,4.6vh)] text-navy shadow-lg">
            {q.cost}
          </div>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 gap-[2vw] px-[2.5vw] pb-[2.5vh] pt-[1.5vh]">
          <div className="flex w-[28%] flex-col items-center justify-center gap-[1.5vh]">
            <Host className="h-[46vh] w-full" />
            <div className="text-center">
              <div className="font-display text-[min(2vw,3.4vh)] text-gold">Ведущий</div>
              <div className="rounded-xl bg-white/10 px-3 py-1 text-[min(1.8vw,3vh)]">
                Отвечает: <b className="text-gold">{players[current]}</b>
              </div>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col gap-[1.6vh] overflow-y-auto">
            {q.type === 'hybrid' && q.illustration && (
              <img
                src={illustrationUrl(q.illustration)}
                alt=""
                className="mx-auto h-[30vh] w-auto rounded-2xl shadow-2xl"
              />
            )}

            <p className="font-display text-[min(2.8vw,4.8vh)] leading-snug text-white drop-shadow">
              {q.text}
            </p>

            <div className="flex flex-wrap gap-[1.2vw]">
              <button type="button" className="btn-ghost" onClick={() => speakKey(q.id, q.text)}>
                🔊 Повторить вопрос
              </button>
              {!revealed && q.type !== 'bonus' && (
                <button type="button" className="btn-gold" onClick={reveal}>
                  👁 Показать ответ
                </button>
              )}
            </div>

            {/* Ответ игрока */}
            {q.type === 'choice' && q.options && (
              <div className="grid grid-cols-2 gap-[1.2vh] gap-x-[1.2vw]">
                {q.options.map((opt) => {
                  const isRight = revealed && opt === q.answer;
                  const isWrong = revealed && opt === picked && opt !== q.answer;
                  const dim = revealed && !isRight && !isWrong;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={revealed}
                      onClick={() => onPick(opt)}
                      className={`rounded-2xl border-[0.4vh] px-[1.5vw] py-[2vh] text-left font-body text-[min(2.2vw,3.6vh)] font-bold transition ${
                        isRight
                          ? 'border-emerald-300 bg-emerald-500 text-white'
                          : isWrong
                            ? 'border-rose-300 bg-rose-700 text-white'
                            : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                      } ${dim ? 'opacity-50' : ''}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {(q.type === 'input' || q.type === 'hybrid') && !revealed && (
              <input
                autoFocus
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') reveal();
                }}
                placeholder="Введите ответ и нажмите «Показать ответ»"
                className="w-full rounded-2xl bg-white px-[1.5vw] py-[1.5vh] font-body text-[min(2.6vw,4.4vh)] font-bold text-navy outline-none ring-[0.5vh] ring-gold/60 focus:ring-gold"
              />
            )}

            {q.type === 'bonus' && !revealed && (
              <div className="flex flex-wrap items-center gap-[1.5vw]">
                {!timerUsed && (
                  <button type="button" className="btn-gold" onClick={startTimer}>
                    ▶ Старт! Таймер {q.timer} сек
                  </button>
                )}
                {timerUsed && (
                  <div className="font-display text-[min(5vw,9vh)] tabular-nums text-gold">{timeLeft}</div>
                )}
                {timerUsed && timeLeft <= 0 && (
                  <div className="font-display text-[min(2.4vw,4vh)] text-rose-300">⏰ Время вышло!</div>
                )}
                <button type="button" className="btn-gold" onClick={reveal}>
                  ✋ Задание сделано — к оценке
                </button>
              </div>
            )}

            {/* Шаг 1 → правильный ответ крупно */}
            {revealed && (
              <div className="animate-popIn rounded-3xl border-[0.3vh] border-gold/70 bg-black/35 px-[2.5vw] py-[2vh] text-center">
                {q.type === 'bonus' ? (
                  <>
                    <div className="font-display text-[min(3.4vw,5.6vh)] text-gold">Задание выполнено?</div>
                    <p className="mt-[1vh] text-[min(2.2vw,3.6vh)] text-white">Оцените ответ компании.</p>
                  </>
                ) : (
                  <>
                    <div className="text-[min(2vw,3.2vh)] text-white/80">
                      {q.type === 'hybrid' ? 'Название гибрида:' : 'Правильный ответ:'}
                    </div>
                    <div className="mt-[0.6vh] font-display text-[min(5vw,8.4vh)] leading-tight text-gold drop-shadow">
                      {q.answer}
                    </div>
                    {q.type === 'hybrid' && q.parts && (
                      <div className="mt-[0.8vh] text-[min(2vw,3.2vh)] text-white/85">
                        = {q.parts.join(' + ')}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Шаг 2 → решение компании */}
            {revealed && !decided && (
              <div className="flex flex-wrap gap-[1.5vw]">
                <button type="button" className="btn-gold" onClick={() => decide(true)}>
                  ✅ Засчитать (+{q.cost} баллов)
                </button>
                <button type="button" className="btn-danger" onClick={() => decide(false)}>
                  ❌ Неверно (0 баллов)
                </button>
              </div>
            )}

            {decided && (
              <div
                className={`animate-popIn rounded-2xl px-[2vw] py-[1.5vh] font-display text-[min(2.8vw,4.6vh)] text-white ${
                  verdict ? 'bg-emerald-500' : 'bg-rose-700'
                }`}
              >
                {verdict ? `✅ Засчитано! +${q.cost} баллов` : '❌ Неверно: 0 баллов'}
                <div className="mt-[0.6vh] text-[min(1.9vw,3vh)] font-body font-bold opacity-90">
                  Ход переходит игроку {players[nextPlayerIndex(current)]}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
