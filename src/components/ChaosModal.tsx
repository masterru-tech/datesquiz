import { useEffect, useRef, useState } from 'react';
import type { Dir, Question } from '../types';
import { addTo, nextPlayerIndex, swap } from '../lib/content';
import { onSpeaking, speakKey, sayReaction, stopVoice } from '../lib/voice';
import { buzz, click, fanfare, firework, whoosh } from '../lib/sfx';
import Host from './Host';
import Motes from './Motes';

interface Props {
  q: Question;
  players: string[];
  current: number;
  dir: Dir;
  scores: number[];
  onResolve: (scores: number[], dir: Dir) => void;
}

interface Result {
  scores: number[];
  dir: Dir;
  title: string;
  text: string;
  tone: 'good' | 'bad' | 'neutral';
  reaction?: string;
}

/** «Мираж бабушки»: фанфара звучит ~1.2 с, голос начинается после неё, чтобы не накладываться. */
const MIRAGE_VOICE_DELAY_MS = 1300;
/** Пауза между звуковым эффектом и репликой ведущей, чтобы они не звучали вместе. */
const SFX_TO_VOICE_MS = 1300;
/** Фолбэк (только если аудио не стартовало): примерно 70 мс на символ + запас. */
const fallbackMs = (text: string) => 1500 + text.length * 70;
const SPIN_TOTAL_TICKS = 26;

const COIN = ['Орёл', 'Решка'];
const CAT = ['+500 баллов', 'Ноль баллов', '−250 баллов', 'Обмен с беднейшим'];
const FATE = ['+450 баллов', 'Обнуление до нуля', 'Смена знака очков', '−450 баллов'];
const MIRAGE_SPIN = ['+200 очков', '−200 очков', 'Обнуление очков у всех'];

/** Индекс самого бедного среди остальных (или −1, если игрок один). */
function poorestOther(scores: number[], cur: number): number {
  let idx = -1;
  scores.forEach((s, i) => {
    if (i !== cur && (idx < 0 || s < scores[idx])) idx = i;
  });
  return idx;
}

/** Индекс самого богатого среди остальных (или −1). */
function richestOther(scores: number[], cur: number): number {
  let idx = -1;
  scores.forEach((s, i) => {
    if (i !== cur && (idx < 0 || s > scores[idx])) idx = i;
  });
  return idx;
}

const setAt = (arr: number[], idx: number, value: number): number[] =>
  arr.map((x, i) => (i === idx ? value : x));

export default function ChaosModal({ q, players, current, dir, scores, onResolve }: Props) {
  const n = players.length;
  const solo = n < 2;
  const right = (current + 1) % n;
  const left = (current - 1 + n) % n;

  const [result, setResult] = useState<Result | null>(null);
  const [boxBad] = useState<number>(() => (Math.random() < 0.5 ? 0 : 1));
  const [spinLabels, setSpinLabels] = useState<string[]>([]);
  const [spinIdx, setSpinIdx] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [twist, setTwist] = useState(false);
  const spinRef = useRef<((k: number) => void) | null>(null);
  const reactTimer = useRef<number>(0);

  const fakeMirage = q.event === 'mirage' && !twist && !result;

  // Озвучка введения (в «Мираже» ведущая молчит до шутки)
  useEffect(() => {
    if (q.event === 'mirage') return;
    speakKey(q.id, q.audio ?? q.text);
    return () => stopVoice();
  }, [q.id, q.event, q.audio, q.text]);

  // «Мираж»: салют, затем фраза бабушки полностью; переход — по onended аудио.
  // Резервный таймер срабатывает только если звук так и не начался.
  useEffect(() => {
    if (q.event !== 'mirage') return;
    fanfare();
    firework();
    let started = false;
    let fallback = 0;
    const phrase = q.audio ?? q.text;
    const unsub = onSpeaking((on) => {
      if (on) started = true;
    });
    const goTwist = () => {
      window.clearTimeout(fallback);
      unsub();
      setTwist(true);
    };
    const voice = window.setTimeout(() => {
      speakKey(q.id, phrase, goTwist);
    }, MIRAGE_VOICE_DELAY_MS);
    fallback = window.setTimeout(() => {
      if (!started) goTwist();
    }, MIRAGE_VOICE_DELAY_MS + fallbackMs(phrase));
    return () => {
      window.clearTimeout(voice);
      window.clearTimeout(fallback);
      unsub();
      stopVoice();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.id, q.event]);

  // Барабан: сначала быстро, потом всё медленнее, останавливается на случайном секторе
  // При размонтировании: сброс отложенной реплики и речи
  useEffect(() => () => {
    window.clearTimeout(reactTimer.current);
    stopVoice();
  }, []);

  useEffect(() => {
    if (!spinning) return;
    const finish = spinRef.current;
    const len = spinLabels.length;
    const final = Math.floor(Math.random() * len);
    let ticks = 0;
    let timer = 0;
    const step = () => {
      ticks += 1;
      if (ticks < SPIN_TOTAL_TICKS) {
        setSpinIdx((i) => (i + 1) % len);
        click();
        const slow = (ticks / SPIN_TOTAL_TICKS) ** 2;
        timer = window.setTimeout(step, 70 + Math.round(slow * 260));
        return;
      }
      setSpinIdx(final);
      setSpinning(false);
      finish?.(final);
    };
    timer = window.setTimeout(step, 70);
    return () => window.clearTimeout(timer);
  }, [spinning]);

  const show = (r: Result) => {
    setResult(r);
    // Эффект звучит первым, реплика ведущей — после него (без наложения)
    window.clearTimeout(reactTimer.current);
    if (r.tone === 'good') fanfare();
    else if (r.tone === 'bad') buzz();
    else click();
    if (r.reaction) {
      const key = r.reaction;
      stopVoice();
      reactTimer.current = window.setTimeout(() => sayReaction(key), SFX_TO_VOICE_MS);
    }
  };

  const spin = (labels: string[], finish: (k: number) => void) => {
    spinRef.current = finish;
    setSpinLabels(labels);
    setSpinIdx(0);
    setSpinning(true);
  };

  const neutral = (title: string, text: string, reaction?: string): Result => ({
    scores,
    dir,
    title,
    text,
    tone: 'neutral',
    reaction,
  });

  // 100 — «Орёл или решка»
  const onCoin = (guess: number) => {
    spin(COIN, (k) => {
      const win = k === guess;
      show({
        scores: addTo(scores, current, win ? 200 : -100),
        dir,
        title: win ? 'Угадали! +200 баллов' : 'Не угадали! −100 баллов',
        text: `Выпала сторона «${COIN[k]}». ${win ? 'Удача на вашей стороне!' : 'Ничего, бывает!'}`,
        tone: win ? 'good' : 'bad',
        reaction: win ? 'coinWin' : 'coinLose',
      });
    });
  };

  // 200 — обмен с соседом справа
  const onSwapRight = (agree: boolean) => {
    if (!agree) {
      show(neutral('Без обмена', 'Осторожность тоже мудрость.'));
      return;
    }
    if (solo) {
      show(neutral('Соседей нет', 'Ходит один игрок, менять не с кем.'));
      return;
    }
    whoosh();
    show({
      scores: swap(scores, current, right),
      dir,
      title: 'Обмен состоялся!',
      text: `${players[current]} ⇄ ${players[right]}`,
      tone: 'neutral',
      reaction: 'swap',
    });
  };

  // 300 — долговая расписка: взять и отдать соседу слева, или отдать в банк
  const onDebt = (take: boolean) => {
    const s = take
      ? addTo(addTo(addTo(scores, current, 300), current, -150), left, 150)
      : addTo(scores, current, -150);
    show({
      scores: s,
      dir,
      title: take ? 'Взяли 300 и отдали 150' : 'Отдали 150 в банк',
      text: take ? `Соседу слева, ${players[left]}, передано 150 баллов.` : 'Баллы ушли в банк.',
      tone: take ? 'good' : 'bad',
      reaction: 'debt',
    });
  };

  // 400 — налог на роскошь
  const onLuxury = () => {
    if (solo) {
      show(neutral('Налог платить некому', 'Вы один за столом.'));
      return;
    }
    if (scores[current] >= Math.max(...scores)) {
      const poor = poorestOther(scores, current);
      show({
        scores: addTo(addTo(scores, current, -250), poor, 250),
        dir,
        title: 'Вы лидер: −250 баллов',
        text: `Самому бедному, ${players[poor]}, достаётся 250.`,
        tone: 'bad',
        reaction: 'luxury',
      });
      return;
    }
    const lead = richestOther(scores, current);
    const take = Math.max(0, Math.min(150, scores[lead]));
    show({
      scores: addTo(addTo(scores, lead, -take), current, take),
      dir,
      title: take > 0 ? `+${take} баллов у лидера` : 'У лидера нечего забрать',
      text: `${players[lead]} отдаёт ${take} баллов.`,
      tone: take > 0 ? 'good' : 'neutral',
      reaction: 'luxury',
    });
  };

  // 500 — рулетка кота в мешке
  const catOutcome = (k: number): Result => {
    if (k === 0) return { scores: addTo(scores, current, 500), dir, title: '+500 баллов!', text: 'Кот выпрыгнул из мешка с золотом!', tone: 'good', reaction: 'catBag' };
    if (k === 1) return { scores, dir, title: 'Ноль баллов', text: 'В мешке пусто... Кот сбежал.', tone: 'neutral', reaction: 'catBag' };
    if (k === 2) return { scores: addTo(scores, current, -250), dir, title: '−250 баллов', text: 'Кот цапнул за руку.', tone: 'bad', reaction: 'catBag' };
    const poor = poorestOther(scores, current);
    if (poor < 0) return neutral('Обмен не с кем', 'Соперников нет.', 'catBag');
    return {
      scores: swap(scores, current, poor),
      dir,
      title: 'Обмен с беднейшим',
      text: `${players[current]} ⇄ ${players[poor]}`,
      tone: 'neutral',
      reaction: 'catBag',
    };
  };

  // 600 — рука из-за печки
  const onHand = (target: number) => {
    const take = Math.max(0, Math.min(300, scores[target]));
    show({
      scores: addTo(addTo(scores, target, -take), current, take),
      dir,
      title: `Забрали ${take} баллов!`,
      text: `У игрока ${players[target]} взято ${take} баллов.`,
      tone: take > 0 ? 'good' : 'neutral',
      reaction: 'hand',
    });
  };

  // 700 — реверс и пошлина
  const onReverse = () => {
    const nd: Dir = dir === 1 ? -1 : 1;
    show({
      scores: addTo(addTo(scores, current, -200), left, 200),
      dir: nd,
      title: 'Ход развернулся!',
      text: `Пошлина 200 баллов уходит соседу слева, ${players[left]}.`,
      tone: 'bad',
      reaction: 'reverse',
    });
  };

  // 800 — две шкатулки (содержимое выбрано случайно при появлении ячейки)
  const onBox = (i: number) => {
    const bad = i === boxBad;
    show(
      bad
        ? { scores: addTo(scores, current, -400), dir, title: 'Пусто... −400 баллов', text: 'В этой шкатулке оказалась неудача.', tone: 'bad' }
        : {
            scores: addTo(addTo(scores, current, 600), right, 200),
            dir,
            title: '+600 баллов вам!',
            text: `200 баллов ушли соседу справа, ${players[right]}.`,
            tone: 'good',
          },
    );
  };

  // 900 — рулетка судьбы
  const fateOutcome = (k: number): Result => {
    const cur = scores[current];
    if (k === 0) return { scores: addTo(scores, current, 450), dir, title: '+450 баллов!', text: 'Судьба улыбнулась.', tone: 'good', reaction: 'fate' };
    if (k === 1) return { scores: setAt(scores, current, 0), dir, title: 'Обнуление', text: 'Очки сгорели до нуля.', tone: 'bad', reaction: 'fate' };
    if (k === 2) return { scores: setAt(scores, current, -cur), dir, title: 'Смена знака!', text: `Было ${cur}, стало ${-cur}.`, tone: 'bad', reaction: 'fate' };
    return { scores: addTo(scores, current, -450), dir, title: '−450 баллов', text: 'Судьба оказалась злодейкой.', tone: 'bad', reaction: 'fate' };
  };

  // 1000 — вторая фаза: три сектора барабана
  const mirageSpinOutcome = (k: number): Result => {
    if (k === 0)
      return { scores: addTo(scores, current, 200), dir, title: '+200 очков!', text: `${players[current]} получает 200 баллов.`, tone: 'good', reaction: 'mirageUp' };
    if (k === 1)
      return { scores: addTo(scores, current, -200), dir, title: '−200 очков', text: `${players[current]} теряет 200 баллов.`, tone: 'bad', reaction: 'mirageDown' };
    return { scores: scores.map(() => 0), dir, title: 'Обнуление у всех', text: 'У всех игроков баллы стали нулём.', tone: 'bad', reaction: 'mirageZero' };
  };

  const renderControls = () => {
    if (result || fakeMirage || spinning) return null;

    if (solo && ['swapRight', 'hand', 'luxury'].includes(q.event ?? '')) {
      return (
        <button type="button" className="btn-gold" onClick={() => show(neutral('Соперников нет', 'Ходит один игрок.'))}>
          ➜ Продолжить
        </button>
      );
    }

    switch (q.event) {
      case 'coin':
        return (
          <div className="flex flex-wrap gap-[1.5vw]">
            <button type="button" className="btn-gold" onClick={() => onCoin(0)}>🦅 Орёл</button>
            <button type="button" className="btn-gold" onClick={() => onCoin(1)}>🪙 Решка</button>
          </div>
        );
      case 'swapRight':
        return (
          <div className="flex flex-wrap gap-[1.5vw]">
            <button type="button" className="btn-gold" onClick={() => onSwapRight(true)}>
              🤝 Меняемся с соседом справа: {players[right]}
            </button>
            <button type="button" className="btn-ghost" onClick={() => onSwapRight(false)}>🙅 Не хочу меняться</button>
          </div>
        );
      case 'debt':
        return (
          <div className="flex flex-wrap gap-[1.5vw]">
            <button type="button" className="btn-gold" onClick={() => onDebt(true)}>
              💰 Взять 300 и отдать 150 соседу слева
            </button>
            <button type="button" className="btn-ghost" onClick={() => onDebt(false)}>🏦 Отдать 150 в банк</button>
          </div>
        );
      case 'luxury':
        return (
          <button type="button" className="btn-gold" onClick={onLuxury}>🏛 Применить налог</button>
        );
      case 'catBag':
        return (
          <button type="button" className="btn-gold" onClick={() => spin(CAT, (k) => show(catOutcome(k)))}>
            🎰 Крутить мешок!
          </button>
        );
      case 'hand':
        return (
          <div className="flex flex-wrap gap-[1vw]">
            {players.map((p, i) =>
              i === current ? null : (
                <button key={i} type="button" className="btn-gold text-[min(2vw,3.4vh)]" onClick={() => onHand(i)}>
                  Забрать у {p}
                </button>
              ),
            )}
          </div>
        );
      case 'reverse':
        return (
          <button type="button" className="btn-gold" onClick={onReverse}>🔄 Развернуть ход</button>
        );
      case 'boxes':
        return (
          <div className="flex flex-wrap gap-[1.5vw]">
            <button type="button" className="btn-gold" onClick={() => onBox(0)}>📦 Левая шкатулка</button>
            <button type="button" className="btn-gold" onClick={() => onBox(1)}>🎁 Правая шкатулка</button>
          </div>
        );
      case 'fate':
        return (
          <button type="button" className="btn-gold" onClick={() => spin(FATE, (k) => show(fateOutcome(k)))}>
            🎰 Крутить рулетку судьбы
          </button>
        );
      case 'mirage':
        return twist ? (
          <button type="button" className="btn-gold" onClick={() => spin(MIRAGE_SPIN, (k) => show(mirageSpinOutcome(k)))}>
            🎡 Вращать барабан
          </button>
        ) : null;
      default:
        return null;
    }
  };

  const nextName = players[nextPlayerIndex(current, n, result ? result.dir : dir)];

  const mirageTwist = q.event === 'mirage' && twist && !result;
  const title = fakeMirage ? q.audio ?? q.text : mirageTwist ? 'Или ... почти..' : q.title;
  const text = fakeMirage || mirageTwist ? '' : q.text;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#01080f]/80 p-[2vh] backdrop-blur-sm">
      <div className="frame-festive bg-festive relative flex h-[94vh] w-[min(96vw,176vh)] flex-col overflow-hidden rounded-[3vh] border-[0.5vh] border-gold">
        <Motes local count={40} />
        <div className="relative z-10 flex items-center justify-between px-[2.5vw] pt-[1.5vh]">
          <div className="font-display text-[min(2.2vw,3.6vh)] text-gold">Колесо хаоса · без вопроса</div>
          <div className="rounded-2xl bg-gold px-[1.6vw] py-[0.6vh] font-display text-[min(2.8vw,4.6vh)] text-navy shadow-lg">
            {q.cost}
          </div>
        </div>

        <div className="relative z-10 flex min-h-0 flex-1 gap-[2vw] px-[2.5vw] pb-[2.5vh] pt-[1.5vh]">
          <div className="flex w-[28%] flex-col items-center justify-center gap-[1.5vh]">
            <Host className="h-[46vh] w-full" />
            <div className="rounded-xl bg-white/10 px-3 py-1 text-[min(1.8vw,3vh)]">
              Ведущая · ходит: <b className="text-gold">{players[current]}</b>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-center gap-[2.4vh]">
            <h2 className="font-display text-[min(4.2vw,7vh)] leading-tight text-gold drop-shadow">{title}</h2>
            <p className="text-[min(2.4vw,4vh)] leading-snug text-white">{text}</p>

            {q.event !== 'mirage' && (
              <button type="button" className="btn-ghost self-start" onClick={() => speakKey(q.id, q.audio ?? q.text)}>
                🔊 Повторить
              </button>
            )}

            {spinning && (
              <div className="rounded-3xl bg-white/10 px-[4vw] py-[3vh] text-center font-display text-[min(4vw,7vh)] text-gold">
                {spinLabels[spinIdx]}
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
                    <span key={i} className="rounded-xl bg-white/10 px-[1vw] py-[0.6vh] text-[min(1.8vw,3vh)] text-white">
                      {p}: <b className="text-gold">{result.scores[i]}</b>
                    </span>
                  ))}
                </div>
                <button type="button" className="btn-gold self-start" onClick={() => onResolve(result.scores, result.dir)}>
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
