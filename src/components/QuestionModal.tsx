import { useEffect, useState } from 'react';
import type { Question } from '../types';
import { COLUMNS, addTo, illustrationUrl, matchesAccept, nextPlayerIndex } from '../lib/content';
import { sayReaction, speakKey, stopVoice } from '../lib/voice';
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

export default function QuestionModal({ q, players, current, scores, onResolve }: Props) {
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [timeLeft, setTimeLeft] = useState(q.timer ?? 0);
  const [timerOn, setTimerOn] = useState(false);

  useEffect(() => {
    speakKey(q.id, q.text);
    return () => stopVoice();
  }, [q.id, q.text]);

  useEffect(() => {
    if (!timerOn || verdict !== null) return;
    if (timeLeft <= 0) {
      buzz();
      setTimerOn(false);
      return;
    }
    const t = window.setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [timerOn, timeLeft, verdict]);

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
  };

  const onType = (value: string) => {
    setTyped(value);
    if (verdict === null && matchesAccept(value, q)) decide(true);
  };

  const onPick = (opt: string) => {
    if (verdict !== null) return;
    click();
    setPicked(opt);
    decide(opt === q.answer);
  };

  const startTimer = () => {
    click();
    setTimerOn(true);
  };

  const gained = verdict ? q.cost : 0;
  const nextName = players[nextPlayerIndex(current)];
  const revealAnswer =
    verdict !== null || (q.type === 'hybrid' && typed.trim().length > 0);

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

            <button
              type="button"
              className="btn-ghost self-start"
              onClick={() => speakKey(q.id, q.text)}
            >
              🔊 Повторить вопрос
            </button>

            {q.type === 'choice' && q.options && (
              <div className="grid grid-cols-2 gap-[1.2vh] gap-x-[1.2vw]">
                {q.options.map((opt) => {
                  const isRight = verdict !== null && opt === q.answer;
                  const isWrong = verdict === false && opt === picked;
                  const dim = verdict !== null && !isRight && !isWrong;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={verdict !== null}
                      onClick={() => onPick(opt)}
                      className={`rounded-2xl border-[0.4vh] px-[1.5vw] py-[2vh] text-left font-body text-[min(2.2vw,3.6vh)] font-bold transition ${
                        isRight
                          ? 'border-emerald-300 bg-emerald-500 text-white'
                          : isWrong
                            ? 'border-rose-300 bg-rose-600 text-white'
                            : 'border-white/30 bg-white/10 text-white hover:bg-white/20'
                      } ${dim ? 'opacity-50' : ''}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}

            {(q.type === 'input' || q.type === 'hybrid') && verdict === null && (
              <>
                <input
                  autoFocus
                  value={typed}
                  onChange={(e) => onType(e.target.value)}
                  placeholder="Введите ответ…"
                  className="w-full rounded-2xl bg-white px-[1.5vw] py-[1.5vh] font-body text-[min(2.6vw,4.4vh)] font-bold text-navy outline-none ring-[0.5vh] ring-gold/60 focus:ring-gold"
                />
                <div className="flex flex-wrap gap-[1.5vw]">
                  <button type="button" className="btn-gold" onClick={() => decide(true)}>
                    ✅ Засчитать (+{q.cost})
                  </button>
                  <button type="button" className="btn-danger" onClick={() => decide(false)}>
                    ❌ Неверно
                  </button>
                </div>
              </>
            )}

            {q.type === 'bonus' && (
              <div className="flex flex-wrap items-center gap-[1.5vw]">
                {verdict === null && !timerOn && timeLeft === (q.timer ?? 0) && (
                  <button type="button" className="btn-gold" onClick={startTimer}>
                    ▶ Старт! Таймер {q.timer} сек
                  </button>
                )}
                {timerOn && (
                  <div className="font-display text-[min(5vw,9vh)] tabular-nums text-gold">
                    {timeLeft}
                  </div>
                )}
                {!timerOn && verdict === null && timeLeft === 0 && (
                  <div className="font-display text-[min(2.4vw,4vh)] text-rose-300">⏰ Время вышло!</div>
                )}
                {verdict === null && (
                  <>
                    <button type="button" className="btn-gold" onClick={() => decide(true)}>
                      ✅ Выполнено (+{q.cost})
                    </button>
                    <button type="button" className="btn-danger" onClick={() => decide(false)}>
                      ❌ Не выполнено (0)
                    </button>
                  </>
                )}
              </div>
            )}

            {verdict !== null && (
              <div
                key={String(verdict)}
                className={`animate-popIn rounded-2xl px-[2vw] py-[1.5vh] font-display text-[min(2.6vw,4.4vh)] text-white ${
                  verdict ? 'bg-emerald-500' : 'bg-rose-600'
                }`}
              >
                {verdict ? `✅ Верно! +${q.cost} баллов` : '❌ Не засчитано: 0 баллов'}
              </div>
            )}

            {revealAnswer && q.answer && (
              <div className="rounded-2xl bg-white/10 px-[2vw] py-[1.5vh] text-[min(2.2vw,3.6vh)] text-white">
                {q.type === 'hybrid' ? '😄 Эталонный ответ: ' : 'Правильный ответ: '}
                <b className="text-gold">{q.answer}</b>
              </div>
            )}

            {verdict !== null && (
              <button
                type="button"
                className="btn-gold self-start"
                onClick={() => onResolve(addTo(scores, current, gained))}
              >
                Дальше ➜ ходит {nextName}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
