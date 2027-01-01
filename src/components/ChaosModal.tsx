import { useEffect, useState } from 'react';
import type { Question } from '../types';
import { addTo, nextPlayerIndex, swap } from '../lib/content';
import { sayReaction, speakKey, stopVoice } from '../lib/voice';
import { buzz, click, firework, fanfare, laugh, whoosh } from '../lib/sfx';
import Host from './Host';
import Motes from './Motes';

interface Props {
  q: Question;
  players: string[];
  current: number;
  scores: number[];
  onResolve: (scores: number[]) => void;
}

interface Result {
  scores: number[];
  title: string;
  text: string;
  tone: 'good' | 'bad' | 'neutral';
}

const CAT_LABELS = ['+500', '+200', '0', '−200 соседу'];

/** «Мираж»: фейковая победа держится 3 секунды (только салют и фанфары), затем резкая шутка ведущего. */
const MIRAGE_HOLD_MS = 3000;

const FIREWORKS = [
  { top: '18%', left: '22%', color: '#f4c35b' },
  { top: '14%', left: '70%', color: '#ff4d6d' },
  { top: '40%', left: '84%', color: '#4dd2ff' },
  { top: '60%', left: '12%', color: '#7cfc98' },
  { top: '70%', left: '60%', color: '#c77dff' },
  { top: '30%', left: '48%', color: '#ffffff' },
];

export default function ChaosModal({ q, players, current, scores, onResolve }: Props) {
  const n = players.length;
  const rightIdx = (current + 1) % n;
  const leftIdx = (current + n - 1) % n;
  let leaderIdx = -1;
  for (let i = 0; i < n; i++) {
    if (i === current) continue;
    if (leaderIdx < 0 || scores[i] > scores[leaderIdx]) leaderIdx = i;
  }
  const leaderAhead = leaderIdx >= 0 && scores[leaderIdx] > scores[current];
  const solo = n < 2;

  const [result, setResult] = useState<Result | null>(null);
  const [shaking, setShaking] = useState(false);
  const [whooshKey, setWhooshKey] = useState(0);
  const [spinIdx, setSpinIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    // В «Мираже» ведущий молчит до розыгрыша: только звуки победы
    if (q.event === 'mirage') return;
    speakKey(q.id, q.audio ?? q.text);
    return () => stopVoice();
  }, [q.id, q.event, q.audio, q.text]);

  // «Ведущий перепутал» / «Мираж»: эффекты при появлении
  useEffect(() => {
    if (q.event !== 'mirage') return;
    fanfare();
    firework();
    const t = window.setTimeout(() => {
      laugh();
      sayReaction('mirage');
      setResult({
        scores: addTo(scores, current, 200),
        title: 'Шутка! На самом деле +200',
        text: 'Ха-ха-ха! Зато честно заработано!',
        tone: 'neutral',
      });
    }, MIRAGE_HOLD_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id]);

  // Рулетка «Кот в мешке»
  useEffect(() => {
    if (!spinning) return;
    const final = Math.floor(Math.random() * CAT_LABELS.length);
    let ticks = 0;
    const id = window.setInterval(() => {
      ticks += 1;
      if (ticks < 26) {
        setSpinIdx((i) => (i + 1) % CAT_LABELS.length);
        click();
        return;
      }
      window.clearInterval(id);
      setSpinIdx(final);
      setSpinning(false);
      const out = catOutcome(final);
      show(out, final === 0 || final === 1 ? 'swap' : 'chaos');
    }, 90);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning]);

  const catOutcome = (i: number): Result => {
    switch (i) {
      case 0:
        return { scores: addTo(scores, current, 500), title: '+500 баллов!', text: 'Кот выпрыгнул из мешка с золотом!', tone: 'good' };
      case 1:
        return { scores: addTo(scores, current, 200), title: '+200 баллов', text: 'Неплохой подарок из мешка.', tone: 'good' };
      case 2:
        return { scores, title: '0 баллов', text: 'В мешке оказалась пустота… Кот сбежал.', tone: 'neutral' };
      default:
        // Один игрок: соседей нет, баллы не уходят никому
        if (solo) return { scores, title: 'Соседей нет', text: 'Ходит один игрок — баллы остаются у вас.', tone: 'neutral' };
        return {
          scores: addTo(addTo(scores, current, -200), rightIdx, 200),
          title: 'Отдаём 200 соседу справа',
          text: `${players[current]} отдаёт 200 баллов: ${players[rightIdx]} получает 200!`,
          tone: 'neutral',
        };
    }
  };

  const show = (r: Result, reaction?: string) => {
    setResult(r);
    if (reaction) sayReaction(reaction);
    if (r.tone === 'good') fanfare();
    else if (r.tone === 'bad') buzz();
    else click();
  };

  const onTrap = () => {
    setShaking(true);
    show(
      {
        scores: addTo(scores, current, -500),
        title: 'Ну я же предупреждал!',
        text: '-500 баллов. Ведущий качает головой…',
        tone: 'bad',
      },
      'trap',
    );
  };

  const onRedBlue = (red: boolean) => {
    show(
      red
        ? { scores: addTo(scores, current, 300), title: 'Красный! +300', text: 'Пламя удачи согрело ваш счёт!', tone: 'good' }
        : { scores: addTo(scores, current, -300), title: 'Синий! −300', text: 'Неудача… держитесь!', tone: 'bad' },
      red ? 'red' : 'blue',
    );
  };

  const onSwap = (target: number) => {
    whoosh();
    setWhooshKey((k) => k + 1);
    window.setTimeout(() => setWhooshKey(0), 1200);
    show(
      {
        scores: swap(scores, current, target),
        title: 'Вжух! Очки поменялись местами',
        text: `${players[current]} ⇄ ${players[target]}`,
        tone: 'neutral',
      },
      'swap',
    );
  };

  const onLeftSwap = (agree: boolean) => {
    if (!agree) {
      show({ scores, title: 'Без обмена', text: 'Осторожность — тоже мудрость!', tone: 'neutral' });
      return;
    }
    whoosh();
    setWhooshKey((k) => k + 1);
    window.setTimeout(() => setWhooshKey(0), 1200);
    show(
      {
        scores: swap(scores, current, leftIdx),
        title: 'Обмен состоялся!',
        text: `${players[current]} ⇄ ${players[leftIdx]}`,
        tone: 'neutral',
      },
      'swap',
    );
  };

  const onMixup = () => {
    const all = scores.map((s) => s + 100);
    show(
      {
        scores: addTo(all, current, 200),
        title: 'Все получают +100!',
        text: `${players[current]} получает ещё +200! Тост за дружбу: пусть в этом году всё сбудется!`,
        tone: 'good',
      },
      'toast',
    );
  };

  const fakeMirage = q.event === 'mirage' && !result;

  const renderControls = () => {
    if (result) return null;
    // Соседей нет (остался один игрок): обмены пропускаются без изменения баллов
    if (solo && (q.event === 'snowSwap' || q.event === 'leftSwap')) {
      return (
        <button
          type="button"
          className="btn-gold"
          onClick={() => show({ scores, title: 'Соседей нет', text: 'Ходит один игрок — баллы остаются у вас.', tone: 'neutral' })}
        >
          ➜ Продолжить
        </button>
      );
    }
    switch (q.event) {
      case 'trap':
        return (
          <button type="button" className="btn-danger" onClick={onTrap}>
            Всё равно открыть!
          </button>
        );
      case 'redblue':
        return (
          <div className="flex gap-[2vw]">
            <button type="button" className="btn-red" onClick={() => onRedBlue(true)}>🟥 Красный</button>
            <button type="button" className="btn-blue" onClick={() => onRedBlue(false)}>🟦 Синий</button>
          </div>
        );
      case 'snowSwap':
        return (
          <div className="flex flex-wrap gap-[1.5vw]">
            <button type="button" className="btn-gold" onClick={() => onSwap(rightIdx)}>
              🤝 Сосед справа: {players[rightIdx]}
            </button>
            {leaderAhead && (
              <button type="button" className="btn-gold" onClick={() => onSwap(leaderIdx)}>
                👑 Текущий лидер: {players[leaderIdx]}
              </button>
            )}
          </div>
        );
      case 'leftSwap':
        return (
          <div className="flex flex-wrap gap-[1.5vw]">
            <button type="button" className="btn-gold" onClick={() => onLeftSwap(true)}>
              🤝 Меняемся с соседом слева: {players[leftIdx]}
            </button>
            <button type="button" className="btn-ghost" onClick={() => onLeftSwap(false)}>
              🙅 Не хочу меняться
            </button>
          </div>
        );
      case 'catBag':
        return (
          <button type="button" className="btn-gold" disabled={spinning} onClick={() => setSpinning(true)}>
            🎰 Крутить мешок!
          </button>
        );
      case 'hostMixup':
        return (
          <button type="button" className="btn-gold" onClick={onMixup}>
            🎉 Ой, что я наделал? Смотрим!
          </button>
        );
      default:
        return null;
    }
  };

  const nextName = players[nextPlayerIndex(current, n)];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#01080f]/80 p-[2vh] backdrop-blur-sm">
      <div className="frame-festive bg-festive relative flex h-[94vh] w-[min(96vw,176vh)] flex-col overflow-hidden rounded-[3vh] border-[0.5vh] border-gold">
        <Motes local count={40} />

        {fakeMirage && (
          <>
            {FIREWORKS.map((f, i) => (
              <span
                key={i}
                className="animate-firework absolute z-20 h-[18vh] w-[18vh] rounded-full"
                style={{ top: f.top, left: f.left, background: `radial-gradient(circle, ${f.color} 0%, transparent 70%)`, animationDelay: `${i * 0.18}s` }}
              />
            ))}
          </>
        )}

        {whooshKey > 0 && (
          <div
            key={whooshKey}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center font-display text-[min(10vw,16vh)] text-gold animate-whoosh"
          >
            ВЖУХ!
          </div>
        )}

        <div className="relative z-10 flex items-center justify-between px-[2.5vw] pt-[2vh]">
          <div className="font-display text-[min(2.2vw,3.6vh)] text-gold">Колесо хаоса · без вопроса</div>
          <div className="rounded-2xl bg-gold px-[1.6vw] py-[0.6vh] font-display text-[min(2.8vw,4.6vh)] text-navy shadow-lg">
            {q.cost}
          </div>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 gap-[2vw] px-[2.5vw] pb-[2.5vh] pt-[1.5vh]">
          <div className="flex w-[28%] flex-col items-center justify-center gap-[1.5vh]">
            <Host className="h-[46vh] w-full" />
            <div className="rounded-xl bg-white/10 px-3 py-1 text-[min(1.8vw,3vh)]">
              Ведущий · ходит: <b className="text-gold">{players[current]}</b>
            </div>
          </div>

          <div className={`flex min-w-0 flex-1 flex-col justify-center gap-[2.4vh] ${shaking ? 'animate-shake' : ''}`}>
            <h2 className="font-display text-[min(4.2vw,7vh)] leading-tight text-gold drop-shadow">
              {fakeMirage ? '+700 баллов!' : q.title}
            </h2>
            <p className="text-[min(2.4vw,4vh)] leading-snug text-white">
              {fakeMirage ? 'Салют, фанфары… Неужели целых семьсот баллов?!' : q.text}
            </p>



            {!fakeMirage && (
              <button type="button" className="btn-ghost self-start" onClick={() => speakKey(q.id, q.audio ?? q.text)}>
                🔊 Повторить
              </button>
            )}

            {q.event === 'catBag' && (
              <div className="rounded-3xl bg-white/10 px-[4vw] py-[3vh] text-center font-display text-[min(4vw,7vh)] text-gold">
                {CAT_LABELS[spinIdx]}
              </div>
            )}

            {renderControls()}

            {result && (
              <div className="animate-popIn flex flex-col gap-[2vh] rounded-3xl bg-black/30 p-[2.5vw]">
                <div className={`font-display text-[min(3.4vw,5.6vh)] ${result.tone === 'bad' ? 'text-rose-300' : 'text-emerald-300'}`}>
                  {result.title}
                </div>
                <p className="text-[min(2.2vw,3.6vh)] text-white">{result.text}</p>
                <div className="flex flex-wrap gap-[1vw]">
                  {players.map((p, i) => (
                    <span key={i} className="rounded-xl bg-white/10 px-[1vw] py-[0.6vh] text-[min(1.9vw,3.2vh)] text-white">
                      {p}: <b className="text-gold">{result.scores[i]}</b>
                    </span>
                  ))}
                </div>
                <button type="button" className="btn-gold self-start" onClick={() => onResolve(result.scores)}>
                  Дальше ➜ ходит {nextName}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
